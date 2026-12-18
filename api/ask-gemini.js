// Retired endpoint: AI質問機能（/api/ask-gemini）はAPI不正利用防止のため廃止されました
export default async function handler(_req, res) {
  return res.status(410).json({
    error: 'AIに質問する機能は廃止されました。',
  });
}
