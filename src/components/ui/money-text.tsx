import type { Language } from '@/domain/language';
import { formatMoney, moneyDirection } from '@/domain/money';
import { useT } from '@/i18n';
import { color, space, type } from '@/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

type MoneyTextProps = {
  amount: number;
  language: Language;
  /** Hides the amount behind dots (the mask setting). */
  masked: boolean;
  size?: 'amount' | 'display';
};

const SIGN = { income: '+', expense: '−', neutral: '' } as const;
const ICON = { income: 'arrow-up-left', expense: 'arrow-down-right' } as const;

export function MoneyText({ amount, language, masked, size = 'amount' }: MoneyTextProps) {
  const t = useT();
  const SPOKEN = { income: t.money.income, expense: t.money.expense, neutral: '' };
  const direction = moneyDirection(amount);
  const formatted = formatMoney(amount, language);
  const textStyle = type[size];

  if (masked) {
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
