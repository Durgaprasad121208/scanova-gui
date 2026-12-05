import type { ThemeConfig } from 'antd';

/** Scanova theme: graphite UI with lime accents (matches the design canvas). */
export const colors = {
  graphite: '#18181B',
  graphite2: '#27272A',
  graphite3: '#3F3F46',
  lime: '#A3E635',
  limeDark: '#4D7C0F',
  limeDeep: '#3F6212',
  limeTint: '#ECFCCB',
  limeRing: '#D9F99D',
  bg: '#F4F4F5',
  border: '#E4E4E7',
  muted: '#52525B',
  success: '#0F6B43',
  successTint: '#E3F5EC',
  danger: '#B42318',
};

const theme: ThemeConfig = {
  token: {
    colorPrimary: colors.graphite,
    colorLink: colors.limeDark,
    colorLinkHover: colors.limeDeep,
    colorSuccess: colors.success,
    colorError: colors.danger,
    colorBgLayout: colors.bg,
    colorBorder: '#D4D4D8',
    colorBorderSecondary: colors.border,
    colorText: colors.graphite,
    colorTextSecondary: colors.muted,
    borderRadius: 10,
    controlHeight: 40,
    fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif',
  },
  components: {
    Layout: { siderBg: colors.graphite, headerBg: '#FFFFFF', bodyBg: colors.bg },
    Menu: {
      darkItemBg: colors.graphite,
      darkItemSelectedBg: colors.graphite2,
      darkItemSelectedColor: '#FFFFFF',
      darkItemColor: '#D4D4D8',
      darkItemHoverBg: colors.graphite2,
    },
    Button: { primaryShadow: 'none', fontWeight: 600 },
    Card: { borderRadiusLG: 14 },
    Table: { headerBg: '#FAFAFA' },
  },
};

export default theme;
