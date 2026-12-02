export const SITE_TITLE = 'JISUB KIM BLOG';
export const SITE_DESCRIPTION = '직접 부딪힌 개발 문제와 해결 과정을 기록합니다.';

export type Lang = 'ko' | 'en';

export const UI = {
	ko: {
		description: SITE_DESCRIPTION,
		home: '/',
		about: '소개',
		privacy: '개인정보처리방침',
		contact: '문의',
		series: '모아보기',
		tools: '도구',
		switchLabel: 'EN',
		updated: 'Last updated on',
	},
	en: {
		description: 'Notes on development problems I ran into and how I solved them.',
		home: '/en/',
		about: 'About',
		privacy: 'Privacy Policy',
		contact: 'Contact',
		series: 'Series',
		tools: 'Tools',
		switchLabel: '한국어',
		updated: 'Last updated on',
	},
} as const;

export const prefix = (lang: Lang): string => (lang === 'en' ? '/en' : '');

export type SeriesId = 'dev' | 'yadam' | 'weaverlet';

export const SERIES: Record<SeriesId, { ko: string; en: string; koDesc: string; enDesc: string }> = {
	dev: {
		ko: '개발 적용기',
		en: 'Dev logs',
		koDesc: '도구와 모델을 실제 작업에 붙여 보고 남긴 기록입니다.',
		enDesc: 'Notes from putting tools and models to work on real tasks.',
	},
	yadam: {
		ko: '야담 낭독 채널 제작기',
		en: 'Building a folk-tale narration channel',
		koDesc: '옛날이야기 낭독 유튜브 채널을 Mac 한 대에서 코드로 만드는 과정입니다.',
		enDesc: 'Building a YouTube channel of narrated Korean folk tales in code, on one Mac.',
	},
	weaverlet: {
		ko: 'Weaverlet',
		en: 'Weaverlet',
		koDesc: '혼자 만들고 있는 Mac용 Markdown 노트 앱 이야기입니다.',
		enDesc: 'The Mac Markdown note app I build on my own.',
	},
};

// 글마다 따로 적지 않고 slug로 묶는다. 새 야담 글은 slug를 yadam-으로 시작한다
const YADAM_OLD = ['muse-image-pipeline-ego-lite', 'wan22-mac-studio-mlx'];
export const seriesOf = (id: string): SeriesId =>
	id.startsWith('weaverlet/') ? 'weaverlet' : id.startsWith('yadam-') || YADAM_OLD.includes(id) ? 'yadam' : 'dev';
