/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,ts,tsx}'],
  // 简历纸张使用 paper.css 的 .rp-* 作用域样式，避免工具类干扰导出排版
  corePlugins: {
    preflight: true
  },
  theme: {
    extend: {
      colors: {
        ink: {
          900: '#0b1020',
          800: '#131a2e',
          700: '#1e2740',
          600: '#2c3752',
          500: '#46536f',
          300: '#cbd5e1',
          100: '#e2e8f0',
          50: '#f8fafc'
        },
        paper: {
          0: '#fffdf8',
          1: '#f7f1e4',
          2: '#ece2cf',
          3: '#ddd0b6'
        },
        cobalt: {
          DEFAULT: '#2f4bff',
          deep: '#1b2f9e',
          soft: '#e6e9ff'
        },
        lime: {
          DEFAULT: '#c6f24e',
          deep: '#7fae12',
          soft: '#f0fbd2'
        },
        amber: {
          brand: '#f5a524',
          soft: '#fdf0d5'
        },
        coral: '#ff4d6d',
        teal: '#0ea5e9',
        violet: '#6d28d9'
      },
      boxShadow: {
        paper: '0 30px 70px -30px rgba(0, 0, 0, 0.85)',
        panel: '0 14px 26px -18px rgba(11, 16, 32, 0.45)',
        glow: '0 0 0 2px #2f4bff, 0 14px 26px -18px rgba(47, 75, 255, 0.8)'
      },
      fontFamily: {
        ui: ['"Inter"', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
}