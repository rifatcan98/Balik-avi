// tiktok-live-connector (v3 şeması) olaylarını oyunun ortak GameEvent biçimine çevirir.

const STREAKABLE_GIFT_TYPE = 1;

function positiveInteger(value) {
  return Number.isInteger(value) && value >= 1 ? value : 0;
}

// Şema, gelmeyen 64 bit kimliği "0" yapar; bunu kullanıcı saymayız.
function validId(value) {
  return typeof value === 'string' && value !== '0' ? value : '';
}

function streakCoins({ gift, repeatCount, repeatEnd }) {
  // Seri sürerken gelen ara olaylar sayılmaz.
  if (gift?.type === STREAKABLE_GIFT_TYPE && !repeatEnd) return 0;
  return positiveInteger(gift?.diamondCount) * positiveInteger(repeatCount);
}

const details = new Map([
  ['comment', (data) => ({ text: typeof data.content === 'string' ? data.content : '' })],
  ['like', (data) => positiveInteger(data.count) && { likes: data.count }],
  ['follow', () => ({})],
  ['share', () => ({})],
  ['gift', (data) => {
    const coins = streakCoins(data);
    return coins && { coins };
  }],
]);

export function normalize(type, data) {
  const user = data?.user;
  const userId = validId(user?.id) || validId(user?.displayId);
  const extra = userId && details.get(type)?.(data);
  if (!extra) return null;
  return { type, userId, name: user.nickname || user.displayId || '', ...extra };
}
