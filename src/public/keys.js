// Yalnızca tek başına P duraklatır; Ctrl+P / Cmd+P tarayıcının yazdır kısayoludur.
export function isPauseKey({ key, ctrlKey, metaKey, altKey, repeat }) {
  return key.toLowerCase() === 'p' && !ctrlKey && !metaKey && !altKey && !repeat;
}
