const theme = window.desktopBootstrap?.initialTheme?.resolvedTheme;

if (theme === "light" || theme === "dark") {
  document.documentElement.dataset.theme = theme;
}
