export const QUIZ_STORAGE_KEYS = {
  metallurgistDay: "udokan_metallurgist_day_quiz",
  safety: "udokan_safety_quiz",
  teamwork: "udokan_teamwork_quiz",
  thrift: "udokan_thrift_quiz",
} as const;

export type QuizStorageKey =
  (typeof QUIZ_STORAGE_KEYS)[keyof typeof QUIZ_STORAGE_KEYS];

export const SAFETY_META = {
  title: "Удокан — это безопасность",
  description:
    "Сможете своим примером доказать, что забота о безопасности заложена в ДНК людей Удокана?",
  coverSrc: "/safety-cover.jpg",
  coverAlt: "Иван и Арина — Удокан это безопасность",
} as const;

export const THRIFT_META = {
  title: "Бережливы ли вы?",
  description:
    "Пройдите короткий тест и узнайте, насколько сильна в вас наша корпоративная ценность «Бережливость».",
} as const;
