/**
 * 在样式加载前恢复配色与明暗，避免暗色或紫色页面先闪现默认背景
 * 两项偏好独立保存；明暗没有手动偏好时跟随系统
 * 无本地存储时仍正常显示，且继续支持直接以 file:// 打开
 */
(() => {
  let preference = null;
  let skinPreference = null;
  try {
    preference = localStorage.getItem("yatcc-home-theme");
    skinPreference = localStorage.getItem("yatcc-home-skin");
  } catch {
    // 某些 file:// 或隐私模式不提供本地存储
  }
  const systemDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme =
    preference === "light" || preference === "dark" ? preference : systemDark ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.skin = skinPreference === "purple" ? "purple" : "green";
})();
