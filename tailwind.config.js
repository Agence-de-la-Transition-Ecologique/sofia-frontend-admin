/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                // Couleurs DSFR accessibles via Tailwind
                'dsfr-blue': 'var(--blue-france-sun-113-625, #000091)',
                'dsfr-blue-light': 'var(--blue-france-975-75, #f5f5fe)',
                'dsfr-blue-dark': 'var(--blue-france-113-625, #000091)',
                'dsfr-text': 'var(--text-default-grey, #161616)',
                'dsfr-text-mention': 'var(--text-mention-grey, #666666)',
                'dsfr-bg': 'var(--background-default-grey, #ffffff)',
                'dsfr-bg-alt': 'var(--background-alt-grey, #f6f6f6)',
                'dsfr-border': 'var(--border-default-grey, #dddddd)',
                'dsfr-success': 'var(--green-tilleul-verveine-850, #1f8d3f)',
                'dsfr-error': 'var(--red-marianne-425-625, #ce0500)',
                'dsfr-warning': 'var(--orange-terre-battue-850, #b34000)',
                'dsfr-info': 'var(--blue-france-sun-113-625, #000091)',
            },
            fontFamily: {
                // Polices DSFR : Marianne pour les titres, Spectral pour le texte
                'marianne': ['Marianne', 'system-ui', 'sans-serif'],
                'spectral': ['Spectral', 'Georgia', 'serif'],
            },
        },
    },
    plugins: [],
}

