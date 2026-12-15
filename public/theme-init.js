try {
  const savedTheme = localStorage.getItem('orvexa_website_theme') ?? localStorage.getItem('taxflow_website_theme');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : systemTheme;
} catch {
  document.documentElement.dataset.theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// Set the motion state before first paint (same rules as MotionProvider in
// src/motion.tsx): animations are ON by default for every visitor — first
// visit, refresh, any page. They are off only when this visitor personally
// switched them off with the header Motion toggle (saved below in the same
// key), so a saved "off" never flashes animations then freezes.
try {
  const savedMotion = localStorage.getItem('orvexa_website_motion') ?? localStorage.getItem('taxflow_website_motion');
  document.documentElement.dataset.motion = savedMotion === 'off' ? 'disabled' : 'enabled';
} catch {
  document.documentElement.dataset.motion = 'enabled';
}
