// Dónde vive la versión que permite jugar de a dos.
export const SITIO = 'https://rojasjulio45.github.io/cabra/';
export const EN_LINEA = /\.github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) && !new URLSearchParams(location.search).has('solo');
