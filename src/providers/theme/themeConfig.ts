import type { ThemeConfig } from 'antd';

/** Scanova theme: graphite UI with lime accents (compact & clean). */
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
    fontSize: 13,
    borderRadius: 8,
    controlHeight: 34,
    controlHeightLG: 38,
    fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif',
  },
  components: {
    Layout: { siderBg: colors.graphite, headerBg: '#FFFFFF', bodyBg: colors.bg },
    Menu: {
      darkItemBg: colors.graphite,
      darkItemSelectedBg: colors.graphite2,
      darkItemSelectedColor: colors.lime,
      darkItemColor: '#D4D4D8',
      darkItemHoverBg: colors.graphite2,
      itemHeight: 36,
    },
    Button: { primaryShadow: 'none', fontWeight: 600 },
    Card: { borderRadiusLG: 12 },
    Message: {
      contentBg: colors.graphite,
      colorText: '#FFFFFF',
      colorSuccess: colors.lime,
      colorError: '#F87171',
      colorInfo: colors.lime,
      colorWarning: '#FBBF24',
      contentPadding: '8px 14px',
      borderRadiusLG: 10,
    },
    Table: { headerBg: '#FAFAFA', cellPaddingBlock: 10, cellPaddingInline: 14 },
  },
};

export default theme;
