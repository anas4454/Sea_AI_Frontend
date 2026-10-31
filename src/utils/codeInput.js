export const normalizeCodeInput = (value) => {
  if (typeof value !== 'string') return '';

  return value.replace(/\r\n?/g, '\n').replace(/[\u00A0\u200B]/g, '');
};
