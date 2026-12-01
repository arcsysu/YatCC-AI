/**
 * 在样式加载前恢复外观，避免暗色页面先闪现浅色背景
 * 手动偏好优先；没有偏好时跟随系统，存储不可用时仍可正常显示
 */
(() => {
  let preference = null;
  try {
    preference = localStorage.getItem("yatcc-home-theme");
  } catch {
    // 某些 file:// 或隐私模式不提供本地存储
  }
  const systemDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme =
    preference === "light" || preference === "dark" ? preference : systemDark ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
})();
