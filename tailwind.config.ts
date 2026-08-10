import type { Config } from "tailwindcss";

// 디자인 토큰: 업로드된 "Warm Organic Modernism" 목업에서 추출한 색상 값
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Primary - Forest Green (헤더 로고, CTA 버튼, 활성 네비)
        primary: {
          50: "#EEF3EE",
          100: "#DCE7DD",
          200: "#B9CFBB",
          300: "#9DB89F",
          400: "#7A9C7D",
          500: "#5E7C60", // 팔레트 기준색
          600: "#4F6B51",
          700: "#47634A", // 실제 버튼에 쓰인 진한 그린
          800: "#334A35",
          900: "#1F2E20",
        },
        // Secondary - Terracotta (강조, 사진 배지, 링크)
        secondary: {
          50: "#FDEEE9",
          100: "#FBD9CE",
          300: "#EE9F86",
          500: "#E27D60", // 팔레트 기준색
          600: "#C96143",
          700: "#A64B31",
        },
        // Tertiary - Mustard Gold (중위험 뱃지, 포인트 아이콘)
        tertiary: {
          50: "#FDF6E3",
          100: "#FBEBB8",
          300: "#F6DE85",
          500: "#F4D35E", // 팔레트 기준색
          600: "#D9B33E",
          700: "#B08A24",
        },
        // 위험도(RiskLevel) 전용 색상 - AI 분석 정의서 HIGH/MEDIUM/LOW 매핑
        risk: {
          high: "#D64545",
          medium: "#D9B33E",
          low: "#5E7C60",
        },
        // Neutral - 크림 배경 계열
        cream: {
          DEFAULT: "#FCF9F4",
          100: "#F6F1E8",
          200: "#E9E4D8",
          300: "#D8D2C2",
        },
        ink: {
          900: "#2B2B26",
          700: "#4A4A43",
          500: "#7A7A70",
          300: "#B4B3A8",
        },
      },
      fontFamily: {
        // 숫자/영문 로고 등 포인트 표기용 - 목업의 세리프 "Aa" 표기 재현
        display: ["Fraunces", "ui-serif", "Georgia", "serif"],
        // 한글 UI 전반 - 가독성 좋은 국문 산세리프
        sans: ["Pretendard", "-apple-system", "BlinkMacSystemFont", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl2: "1.25rem",
        pill: "999px",
      },
      boxShadow: {
        card: "0 2px 10px 0 rgba(43, 43, 38, 0.06)",
        floating: "0 8px 24px 0 rgba(43, 43, 38, 0.14)",
      },
    },
  },
  plugins: [],
} satisfies Config;
