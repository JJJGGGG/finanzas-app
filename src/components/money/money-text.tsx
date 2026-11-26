import { useLanguageSetting } from '@/hooks/use-language-setting';
import { useMaskSetting } from '@/hooks/use-mask-setting';
import { useT } from '@/i18n';
import { color, space, type } from '@/theme';
import { formatMoney, moneyDirection } from '@/utils/money/format-money';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

type MoneyTextProps = {
  amount: number;
  size?: 'amount' | 'display';
  /** Ignore the global mask (e.g. reviewing a draft the user just dictated). */
  forceVisible?: boolean;
};

const SIGN = { income: '+', expense: '−', neutral: '' } as const;
const ICON = { income: 'arrow-up-left', expense: 'arrow-down-right' } as const;

export function MoneyText({ amount, size = 'amount', forceVisible }: MoneyTextProps) {
  const { language } = useLanguageSetting();
  const { masked } = useMaskSetting();
  const t = useT();
  const SPOKEN = { income: t.money.income, expense: t.money.expense, neutral: '' };
  const hidden = masked && !forceVisible;
  const direction = moneyDirection(amount);
  const formatted = formatMoney(amount, language);
  const textStyle = type[size];

  if (hidden) {
    return (
      <Text accessibilityLabel={t.money.hidden} style={[textStyle, { color: color.money.neutral }]}>
        ••••
      </Text>
    );
  }

  const tint = color.money[direction];
  return (
    <View
      accessible
      accessibilityLabel={`${SPOKEN[direction]} ${formatted}`.trim()}
      style={styles.row}>
      {direction !== 'neutral' && (
        <MaterialCommunityIcons name={ICON[direction]} size={size === 'display' ? 24 : 16} color={tint} />
      )}
      <Text style={[textStyle, { color: tint }]}>
        {SIGN[direction]}
        {formatted}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
});
