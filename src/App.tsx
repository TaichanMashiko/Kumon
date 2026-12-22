import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FeedbackModal } from './components/FeedbackModal';
import { LoginView } from './components/LoginView';
import { Navbar } from './components/Navbar';
import { PrimeSearchModal } from './components/PrimeSearchModal';
import { RoleSetupView, type RoleSetupPayload } from './components/RoleSetupView';
import { StudentDashboard } from './components/StudentDashboard';
import { StudentProfileModal } from './components/StudentProfileModal';
import { StudyGoalModal } from './components/StudyGoalModal';
import { TeacherDashboard } from './components/TeacherDashboard';
import { isHalfWidthKatakanaName, toHalfWidthKatakana } from './lib/kanaUtils';
import {
  clearUserSession,
  getSavedUser,
  getStudentAccounts,
  saveUserSession,
  signOutFirebase,
  subscribeFirebaseAuth,
  type FirebaseIdentity,
} from './lib/auth';
import { getStepSummary } from './lib/contentLoader';
import { isFirebaseConfigured } from './lib/firebase';
import {
  createDefaultStudentProgress,
  ensureUserInFirestore,
  fetchUserProfileFromFirestore,
  removeFriendNiceFromFirestore,
  saveAnonymousStandingToFirestore,
  saveRemediationOutcomeToFirestore,
  saveStudentProgressToFirestore,
  sendFriendNiceToFirestore,
  subscribeAnonymousStandings,
  subscribeFriendNices,
  subscribeSharedVariantsFromFirestore,
  subscribeSingleStudentProgress,
  subscribeTeacherDashboardData,
} from './lib/firestoreSync';
import {
  buildAnonymousStandingEntry,
  buildFriendNiceId,
  computeStudentStandings,
  type AnonymousStandingEntry,
  type FriendNiceReaction,
} from './lib/standings';
import {
  assignStudentStep,
  loadProgressStore,
  purgeDateRecordsForStudent,
  recordClarityRating,
  recordConfusionNote,
  resetProgressStore,
  saveProgressStore,
  setActiveVariantForStep,
  setStudentFollowUpAcknowledged,
  submitStepAttempt,
  toggleFavoriteFriend,
  toggleStudentFreeSelect,
  toggleStudentSelfStudy,
  updateStudentPassThreshold,
  updateStudentStudyGoal,
  updateStudentTestScope,
  type ProgressMap,
} from './lib/store';
import {
  loadSharedVariantPool,
  saveSharedVariantPool,
} from './lib/variantStore';
import type {
  StudentProgress,
  UserAccount,
  VariantProblemSet,
} from './types/curriculum';

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(() =>
    isFirebaseConfigured ? null : getSavedUser()
  );
  const [pendingIdentity, setPendingIdentity] = useState<FirebaseIdentity | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(!isFirebaseConfigured);
  const [students, setStudents] = useState<UserAccount[]>(() =>
    isFirebaseConfigured ? [] : getStudentAccounts()
  );
  const [progressStore, setProgressStore] = useState<ProgressMap>(() =>
    isFirebaseConfigured ? {} : loadProgressStore()
  );
  const [variantPool, setVariantPool] = useState<VariantProblemSet[]>(() =>
    loadSharedVariantPool()
  );
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [studentGoalModalOpen, setStudentGoalModalOpen] = useState(false);
  const [primeSearchOpen, setPrimeSearchOpen] = useState(false);
  const [studentSelectedViewStepId, setStudentSelectedViewStepId] = useState<string | null>(null);
  const [googleDisplayName, setGoogleDisplayName] = useState<string>('');
  const [teacherOpenFeedbackCount, setTeacherOpenFeedbackCount] = useState<number>(0);
  const [teacherNotificationsOpen, setTeacherNotificationsOpen] = useState<boolean>(false);
  const [standingEntries, setStandingEntries] = useState<AnonymousStandingEntry[]>([]);
  const [friendNices, setFriendNices] = useState<FriendNiceReaction[]>([]);
  const syncedStandingHashRef = useRef<Map<string, string>>(new Map());

  // Subscribe to Firebase Auth state
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsub = subscribeFirebaseAuth((identity) => {
      if (!identity) {
        setUser(null);
        setPendingIdentity(null);
        setGoogleDisplayName('');
        setAuthReady(true);
        return;
      }

      setGoogleDisplayName(identity.name || '');

      fetchUserProfileFromFirestore(identity.uid)
        .then(async (profile) => {
          if (profile) {
            // 既存生徒でもGoogleアカウントに紐づく半角カタカナ名があれば自動で最新同期する
            const normalizedKana = toHalfWidthKatakana(identity.name || '');
            if (
              profile.role === 'student' &&
              isHalfWidthKatakanaName(normalizedKana) &&
              profile.name !== normalizedKana
            ) {
              const syncedProfile: UserAccount = {
                ...profile,
                name: normalizedKana,
                initials: normalizedKana.slice(0, 1).toUpperCase(),
              };
              setUser(syncedProfile);
              setPendingIdentity(null);
              void ensureUserInFirestore(syncedProfile).catch(() => {});
            } else {
              setUser(profile);
              setPendingIdentity(null);
            }
          } else {
            setUser(null);
            setPendingIdentity(identity);
          }
        })
        .catch(() => {
          setUser(null);
          setPendingIdentity(identity);
        })
        .finally(() => {
          setAuthReady(true);
        });
    });
    return unsub;
  }, []);

  // Subscribe to Firestore real-time data based on role
  useEffect(() => {
    if (!isFirebaseConfigured || !user) return;

    const unsubVariants = subscribeSharedVariantsFromFirestore((remoteVariants) => {
      setVariantPool(remoteVariants);
      saveSharedVariantPool(remoteVariants);
    });

    if (user.role === 'student') {
      const unsubProg = subscribeSingleStudentProgress(user.id, (prog) => {
        setProgressStore((prev) => ({ ...prev, [user.id]: prog }));
      });
      const unsubStandings = subscribeAnonymousStandings((entries) => {
        setStandingEntries(entries);
      });
      const unsubNices = subscribeFriendNices((nices) => {
        setFriendNices(nices);
      });
      return () => {
        unsubVariants();
        unsubProg();
        unsubStandings();
        unsubNices();
      };
    }

    const unsubTeacher = subscribeTeacherDashboardData((remoteStudents, remoteProgress) => {
      setStudents(remoteStudents);
      setProgressStore(remoteProgress);
    });
    return () => {
      unsubVariants();
      unsubTeacher();
    };
  }, [user]);

  // 生徒本人の匿名立ち位置・直近クリア吹き出しを自動同期
  const activeStudentProgressForSync =
    user?.role === 'student' ? progressStore[user.id] : undefined;
  useEffect(() => {
    if (!isFirebaseConfigured || !user || user.role !== 'student' || !activeStudentProgressForSync) {
      return;
    }
    const entry = buildAnonymousStandingEntry(user, activeStudentProgressForSync);
    const sig = `${entry.displayName || ''}|${entry.classGroup}|${entry.completedCount}|${entry.currentStepNumber}|${entry.weeklyClearedCount}|${entry.weeklySolvedCount}|${entry.totalSolvedProblems}|${entry.recentClear?.clearedAt || ''}`;
    if (syncedStandingHashRef.current.get(user.id) === sig) return;
    syncedStandingHashRef.current.set(user.id, sig);
    void saveAnonymousStandingToFirestore(entry);
  }, [user, activeStudentProgressForSync]);

  // 教員がダッシュボードを開いた際、既存生徒全員の立ち位置・フレンド情報をバックフィル同期
  useEffect(() => {
    if (!isFirebaseConfigured || !user || user.role !== 'teacher' || students.length === 0) {
      return;
    }
    for (const stu of students) {
      const prog = progressStore[stu.id];
      if (!prog) continue;
      const entry = buildAnonymousStandingEntry(stu, prog);
      const sig = `${entry.displayName || ''}|${entry.classGroup}|${entry.completedCount}|${entry.currentStepNumber}|${entry.weeklyClearedCount}|${entry.weeklySolvedCount}|${entry.totalSolvedProblems}|${entry.recentClear?.clearedAt || ''}`;
      if (syncedStandingHashRef.current.get(stu.id) === sig) continue;
      syncedStandingHashRef.current.set(stu.id, sig);
      void saveAnonymousStandingToFirestore(entry);
    }
  }, [user, students, progressStore]);

  const refreshVariantPool = useCallback(() => {
    setVariantPool(loadSharedVariantPool());
  }, []);

  const persistIfFirebase = (prog: StudentProgress | undefined) => {
    if (isFirebaseConfigured && prog) {
      void saveStudentProgressToFirestore(prog);
    }
  };

  const handleDemoLogin = (account: UserAccount) => {
    if (!isFirebaseConfigured) {
      saveUserSession(account);
    }
    setUser(account);
  };

  const handleCompleteRoleSetup = async (payload: RoleSetupPayload) => {
    if (!pendingIdentity) return;
    const newAccount: UserAccount = {
      id: pendingIdentity.uid,
      name: payload.displayName,
      email: pendingIdentity.email,
      role: payload.role,
      classLabel: payload.classLabel,
      ...(payload.grade ? { grade: payload.grade } : {}),
      ...(payload.classNumber ? { classNumber: payload.classNumber } : {}),
      ...(payload.studentNumber ? { studentNumber: payload.studentNumber } : {}),
      initials: payload.displayName.slice(0, 1).toUpperCase(),
    };
    await ensureUserInFirestore(newAccount);
    setPendingIdentity(null);
    setUser(newAccount);
  };

  const handleLogout = () => {
    if (isFirebaseConfigured) {
      void signOutFirebase();
    } else {
      clearUserSession();
    }
    setPendingIdentity(null);
    setUser(null);
  };

  const friendDirectoryEntries = useMemo(() => {
    if (isFirebaseConfigured) {
      return standingEntries;
    }
    return students
      .filter((s) => progressStore[s.id])
      .map((s) => buildAnonymousStandingEntry(s, progressStore[s.id]));
  }, [standingEntries, students, progressStore]);

  const currentStudentStandings = useMemo(() => {
    if (!user || user.role !== 'student') return null;
    const stuProg = progressStore[user.id] ?? createDefaultStudentProgress(user.id);
    const myEntry = buildAnonymousStandingEntry(user, stuProg);
    return computeStudentStandings(myEntry, friendDirectoryEntries);
  }, [user, friendDirectoryEntries, progressStore]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] text-xs font-medium text-neutral-500">
        読み込み中...
      </div>
    );
  }

  if (pendingIdentity && !user) {
    return (
      <RoleSetupView
        name={pendingIdentity.name}
        email={pendingIdentity.email}
        onComplete={handleCompleteRoleSetup}
        onCancel={handleLogout}
      />
    );
  }

  if (!user) {
    return <LoginView onDemoLogin={handleDemoLogin} />;
  }

  const currentStudentProgress =
    user.role === 'student'
      ? progressStore[user.id] ?? createDefaultStudentProgress(user.id)
      : null;

  const currentStepTitle =
    user.role === 'student' && currentStudentProgress
      ? getStepSummary(currentStudentProgress.currentStepId).title
      : '教員管理';

  const handleUpdateUserProfile = async (updated: UserAccount) => {
    if (isFirebaseConfigured) {
      await ensureUserInFirestore(updated);
    }
    if (user && user.id === updated.id) {
      setUser(updated);
      if (!isFirebaseConfigured) {
        saveUserSession(updated);
      }
    }
    setStudents((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s))
    );
  };

  const normalizedGoogleKana = toHalfWidthKatakana(googleDisplayName || '');
  const lockedStudentGoogleKana = isHalfWidthKatakanaName(normalizedGoogleKana)
    ? normalizedGoogleKana
    : undefined;

  const handleStudentSelectStep = (stepId: string | null) => {
    if (
      stepId &&
      user.role === 'student' &&
      currentStudentProgress?.freeSelectEnabled
    ) {
      setProgressStore((prev) => {
        const base = prev[user.id]
          ? prev
          : { ...prev, [user.id]: currentStudentProgress };
        const next = assignStudentStep(base, user.id, stepId);
        persistIfFirebase(next[user.id]);
        return next;
      });
      setStudentSelectedViewStepId(null);
    } else {
      setStudentSelectedViewStepId(stepId);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F4]">
      <Navbar
        user={user}
        stepSubtitle={currentStepTitle}
        onOpenFeedback={() => setFeedbackOpen(true)}
        onOpenPrimeSearch={() => setPrimeSearchOpen(true)}
        onOpenProfileEdit={
          user.role === 'student' ? () => setProfileEditOpen(true) : undefined
        }
        studentProgress={currentStudentProgress}
        studentSelectedViewStepId={studentSelectedViewStepId}
        onStudentSelectViewStepId={handleStudentSelectStep}
        onOpenStudentGoalModal={
          user.role === 'student' ? () => setStudentGoalModalOpen(true) : undefined
        }
        teacherNotificationCount={teacherOpenFeedbackCount}
        teacherNotificationActive={teacherNotificationsOpen}
        onToggleTeacherNotifications={
          user.role === 'teacher'
            ? () => setTeacherNotificationsOpen((prev) => !prev)
            : undefined
        }
        onLogout={handleLogout}
      />

      {primeSearchOpen && (
        <PrimeSearchModal
          role={user.role}
          studentProgress={currentStudentProgress}
          onSelectStep={user.role === 'student' ? handleStudentSelectStep : undefined}
          onClose={() => setPrimeSearchOpen(false)}
        />
      )}

      {studentGoalModalOpen && user.role === 'student' && currentStudentProgress && (
        <StudyGoalModal
          studentName={user.name}
          progress={currentStudentProgress}
          editorRole="student"
          onSave={(goal) => {
            setProgressStore((prev) => {
              const base = prev[user.id]
                ? prev
                : { ...prev, [user.id]: currentStudentProgress };
              const next = updateStudentStudyGoal(base, user.id, goal);
              persistIfFirebase(next[user.id]);
              return next;
            });
          }}
          onClose={() => setStudentGoalModalOpen(false)}
        />
      )}

      {profileEditOpen && user.role === 'student' && (
        <StudentProfileModal
          student={user}
          allowNameEdit={!lockedStudentGoogleKana}
          lockedGoogleKanaName={lockedStudentGoogleKana}
          editorRole="student"
          onSave={handleUpdateUserProfile}
          onClose={() => setProfileEditOpen(false)}
        />
      )}

      {feedbackOpen && (
        <FeedbackModal
          user={user}
          currentStepId={currentStudentProgress?.currentStepId}
          currentStepTitle={currentStepTitle}
          onClose={() => setFeedbackOpen(false)}
        />
      )}

      {user.role === 'student' && currentStudentProgress ? (
        <StudentDashboard
          user={user}
          progress={currentStudentProgress}
          standings={currentStudentStandings}
          friendEntries={friendDirectoryEntries}
          friendNices={friendNices}
          onToggleFavoriteFriend={(friendId) => {
            setProgressStore((prev) => {
              const base = prev[user.id]
                ? prev
                : { ...prev, [user.id]: currentStudentProgress };
              const next = toggleFavoriteFriend(base, user.id, friendId);
              persistIfFirebase(next[user.id]);
              return next;
            });
          }}
          onToggleFriendNice={(friend) => {
            if (!friend.recentClear || friend.studentId === user.id) return;
            const niceId = buildFriendNiceId(
              friend.studentId,
              user.id,
              friend.recentClear.clearedAt
            );
            const already = friendNices.some((n) => n.id === niceId);
            if (already) {
              setFriendNices((prev) => prev.filter((n) => n.id !== niceId));
              void removeFriendNiceFromFirestore(niceId);
            } else {
              const reaction: FriendNiceReaction = {
                id: niceId,
                targetStudentId: friend.studentId,
                fromStudentId: user.id,
                fromDisplayName: (user.name || '生徒').slice(0, 100),
                stepNumber: friend.recentClear.stepNumber,
                clearedAt: friend.recentClear.clearedAt,
                createdAt: new Date().toISOString(),
              };
              setFriendNices((prev) => [...prev.filter((n) => n.id !== niceId), reaction]);
              void sendFriendNiceToFirestore(reaction);
            }
          }}
          selectedViewStepId={studentSelectedViewStepId}
          onSelectViewStepId={setStudentSelectedViewStepId}
          onRateClarity={(stepId, score) => {
            setProgressStore((prev) => {
              const base = prev[user.id]
                ? prev
                : { ...prev, [user.id]: currentStudentProgress };
              const next = recordClarityRating(base, user.id, stepId, score);
              persistIfFirebase(next[user.id]);
              return next;
            });
          }}
          onAddConfusionNote={(stepId, note) => {
            setProgressStore((prev) => {
              const base = prev[user.id]
                ? prev
                : { ...prev, [user.id]: currentStudentProgress };
              const next = recordConfusionNote(base, user.id, stepId, note);
              persistIfFirebase(next[user.id]);
              return next;
            });
          }}
          onSelfGradeSubmit={(stepId, correctCount, totalCount, variantId) => {
            const accuracyPercent = Math.round((correctCount / totalCount) * 100);
            const base = progressStore[user.id]
              ? progressStore
              : { ...progressStore, [user.id]: currentStudentProgress };
            const result = submitStepAttempt(base, {
              studentId: user.id,
              stepId,
              accuracyPercent,
              correctCount,
              totalCount,
              mode: 'self-study',
              approvedBy: `${user.name}（自習自己採点）`,
              variantId,
            });
            setProgressStore(result.store);
            persistIfFirebase(result.store[user.id]);
            if (isFirebaseConfigured && result.newRemediationOutcome) {
              void saveRemediationOutcomeToFirestore(result.newRemediationOutcome);
            }
            return { passed: result.passed, nextStepId: result.nextStepId };
          }}
          onStartRemediation={(
            remediationStepId,
            fromTargetStepId,
            lastAccuracy,
            studentReason
          ) => {
            setProgressStore((prev) => {
              const base = prev[user.id]
                ? prev
                : { ...prev, [user.id]: currentStudentProgress };
              const withNote = studentReason
                ? recordConfusionNote(base, user.id, fromTargetStepId, `[つまずき診断] ${studentReason}`)
                : base;
              const next = assignStudentStep(withNote, user.id, remediationStepId, {
                fromTargetStepId,
                lastAccuracy,
              });
              persistIfFirebase(next[user.id]);
              return next;
            });
          }}
          onSelectVariantNumber={(stepId, variantNumber) => {
            setProgressStore((prev) => {
              const base = prev[user.id]
                ? prev
                : { ...prev, [user.id]: currentStudentProgress };
              const next = setActiveVariantForStep(base, user.id, stepId, variantNumber);
              persistIfFirebase(next[user.id]);
              return next;
            });
          }}
          onVariantPoolChanged={refreshVariantPool}
        />
      ) : (
        <TeacherDashboard
          teacher={user}
          students={students}
          progressStore={progressStore}
          variantPool={variantPool}
          notificationsOpen={teacherNotificationsOpen}
          onNotificationsOpenChange={setTeacherNotificationsOpen}
          onOpenFeedbackCountChange={setTeacherOpenFeedbackCount}
          onApproveStep={(studentId, stepId, accuracyPercent, comment, correctCount) => {
            const totalCount = getStepSummary(stepId).questionCount;
            const resolvedCorrect =
              correctCount !== undefined
                ? correctCount
                : Math.round((accuracyPercent / 100) * totalCount);
            const result = submitStepAttempt(progressStore, {
              studentId,
              stepId,
              accuracyPercent,
              correctCount: resolvedCorrect,
              totalCount,
              mode: 'teacher',
              approvedBy: user.name,
              comment,
            });
            setProgressStore(result.store);
            persistIfFirebase(result.store[studentId]);
            if (isFirebaseConfigured && result.newRemediationOutcome) {
              void saveRemediationOutcomeToFirestore(result.newRemediationOutcome);
            }
            return { passed: result.passed };
          }}
          onAssignStep={(studentId, stepId, remediationMeta) => {
            setProgressStore((prev) => {
              const next = assignStudentStep(prev, studentId, stepId, remediationMeta);
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onToggleSelfStudy={(studentId, enabled) => {
            setProgressStore((prev) => {
              const next = toggleStudentSelfStudy(prev, studentId, enabled);
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onBulkToggleSelfStudy={(enabled, targetStudentIds) => {
            let next = progressStore;
            const ids = targetStudentIds ?? students.map((s) => s.id);
            for (const sid of ids) {
              next = toggleStudentSelfStudy(next, sid, enabled);
              persistIfFirebase(next[sid]);
            }
            setProgressStore(next);
          }}
          onToggleFreeSelect={(studentId, enabled) => {
            setProgressStore((prev) => {
              const next = toggleStudentFreeSelect(prev, studentId, enabled);
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onBulkToggleFreeSelect={(enabled, targetStudentIds) => {
            let next = progressStore;
            const ids = targetStudentIds ?? students.map((s) => s.id);
            for (const sid of ids) {
              next = toggleStudentFreeSelect(next, sid, enabled);
              persistIfFirebase(next[sid]);
            }
            setProgressStore(next);
          }}
          onResolveFirstLoginFreeSelect={(decisions) => {
            let next = progressStore;
            for (const [stuId, allowFree] of Object.entries(decisions)) {
              next = toggleStudentFreeSelect(next, stuId, allowFree);
              persistIfFirebase(next[stuId]);
            }
            setProgressStore(next);
          }}
          onUpdatePassThreshold={(studentId, threshold) => {
            setProgressStore((prev) => {
              const next = updateStudentPassThreshold(prev, studentId, threshold);
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onUpdateStudyGoal={(studentId, goal) => {
            setProgressStore((prev) => {
              const next = updateStudentStudyGoal(prev, studentId, goal);
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onToggleFollowUpAck={(studentId, acknowledged) => {
            setProgressStore((prev) => {
              const next = setStudentFollowUpAcknowledged(
                prev,
                studentId,
                acknowledged ? user.name : null
              );
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onBulkUpdateTestScope={(studentIds, scope) => {
            setProgressStore((prev) => {
              let next = prev;
              for (const sid of studentIds) {
                next = updateStudentTestScope(next, sid, scope);
                persistIfFirebase(next[sid]);
              }
              return next;
            });
          }}
          onUpdateStudentProfile={handleUpdateUserProfile}
          onBatchPurgeDateRecords={async (targetDateJst, studentIds) => {
            const nextStore: ProgressMap = { ...progressStore };
            const writes: Array<Promise<void>> = [];
            for (const sid of studentIds) {
              const cur = nextStore[sid];
              if (!cur) continue;
              const cleaned = purgeDateRecordsForStudent(cur, targetDateJst);
              nextStore[sid] = cleaned;
              if (isFirebaseConfigured) {
                writes.push(saveStudentProgressToFirestore(cleaned));
              }
            }
            saveProgressStore(nextStore);
            setProgressStore(nextStore);
            if (writes.length > 0) {
              await Promise.all(writes);
            }
          }}
          onResetDemo={() => setProgressStore(resetProgressStore())}
        />
      )}
    </div>
  );
}
