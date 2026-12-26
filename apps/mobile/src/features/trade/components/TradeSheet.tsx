import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import type { Quote, TradeSide } from '@memex/shared';
import { coins, plainPct } from '@/lib/format';
import { colors, fonts, opacities, radii, sizes, space, tabular, type } from '@/theme';
import {
  Body,
  BottomSheet,
  Button,
  Caption,
  haptics,
  Icon,
  Num,
  PickChip,
  PressableScale,
  Skeleton,
  Title,
  type IconName,
} from '@/ui';
import { isPriceMoved, usePlaceTrade, useQuote } from '../hooks';

const PRESETS = [10, 50, 100];
const MAX_DIGITS = 5;

type Props = {
  memeId: string;
  caption: string;
  price: number;
  side: TradeSide;
  /** Shares you own now. */
  owned: number;
  onClosed: () => void;
};

export function TradeSheet(props: Props) {
  return (
    <BottomSheet
      label={props.side === 'buy' ? 'Buy shares' : 'Sell shares'}
      onClosed={props.onClosed}
    >
      <Contents {...props} />
    </BottomSheet>
  );
}

function StepButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityLabel={label}
      style={styles.step}
      onPress={() => {
        haptics.selection();
        onPress();
      }}
    >
      <Icon name={icon} size={space[24]} />
    </PressableScale>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.line}>
      <Body color="text2">{label}</Body>
      <Num variant="body">{children}</Num>
    </View>
  );
}

function Contents({ memeId, caption, price, side, owned }: Props) {
  const buying = side === 'buy';
  const [shares, setShares] = useState(buying ? 50 : Math.min(50, owned));
  const { data, isError, isFetching, isPlaceholderData, refetch } = useQuote({
    memeId,
    side,
    shares,
  });
  const { trade, isPending, error } = usePlaceTrade();

  // `possible` belongs to the share count it was asked for, so old figures can't be confirmed.
  const fresh: Quote | undefined = isPlaceholderData ? undefined : data;
  const max = data?.maxShares;

  let label = buying ? 'Confirm buy' : 'Confirm sell';
  if (isPending) label = buying ? 'Buying…' : 'Selling…';
  else if (shares === 0) label = 'Enter how many shares';
  else if (fresh && !fresh.possible) label = buying ? 'Not enough coins' : `You own ${owned}`;

  const confirm = () => {
    if (!fresh?.possible) return;
    trade({ memeId, side, shares, quotedTotal: fresh.total }, (result) =>
      router.push({ pathname: '/trade/[id]', params: { id: result.trade.id } }),
    );
  };

  return (
    <>
      <View>
        <Title accessibilityRole="header">{buying ? 'Buy shares' : 'Sell shares'}</Title>
        <Caption numberOfLines={1}>
          {caption} · {coins(fresh?.price ?? price)} / share
        </Caption>
      </View>

      <View style={styles.stepper}>
        <StepButton
          icon="remove"
          label="One share less"
          onPress={() => setShares((n) => Math.max(1, n - 1))}
        />
        <View style={styles.count}>
          <TextInput
            accessibilityLabel="Number of shares"
            value={shares === 0 ? '' : String(shares)}
            onChangeText={(text) => setShares(Number(text.replace(/\D/g, '').slice(0, MAX_DIGITS)))}
            keyboardType="number-pad"
            maxLength={MAX_DIGITS}
            selectTextOnFocus
            placeholder="0"
            placeholderTextColor={colors.text3}
            selectionColor={colors.accent}
            style={styles.input}
          />
          <Caption>{shares === 1 ? 'share' : 'shares'}</Caption>
        </View>
        <StepButton
          icon="add"
          label="One share more"
          onPress={() => setShares((n) => Math.min(99_999, n + 1))}
        />
      </View>

      <View style={styles.presets} accessibilityRole="radiogroup">
        {PRESETS.map((n) => (
          <PickChip
            key={n}
            label={String(n)}
            selected={shares === n}
            style={styles.grow}
            disabled={!buying && n > owned}
            onPress={() => setShares(n)}
          />
        ))}
        <PickChip
          label={buying ? 'Max' : 'All'}
          selected={max !== undefined && shares === max && !PRESETS.includes(max)}
          disabled={!max}
          style={styles.grow}
          onPress={() => max && setShares(max)}
        />
      </View>

      <View style={styles.quote}>
        {data && shares > 0 ? (
          <View style={[styles.lines, isPlaceholderData && styles.stale]}>
            <Line label="Avg price">{coins(data.avgPrice)}</Line>
            <Line label="Price impact">{plainPct(data.impactPct)}</Line>
            <Line label="Balance after">{data.possible ? coins(data.balanceAfter) : '–'}</Line>
            <View style={styles.total}>
              <Body style={styles.strong}>{buying ? 'Total' : 'You get'}</Body>
              <Num variant="body" style={styles.strong}>
                {coins(data.total)} coins
              </Num>
            </View>
          </View>
        ) : isError && !isFetching ? (
          <View style={styles.failed}>
            <Body color="text2">Couldn’t get a quote.</Body>
            <Button label="Try again" variant="secondary" compact onPress={() => void refetch()} />
          </View>
        ) : (
          <Skeleton height={QUOTE_HEIGHT} />
        )}
      </View>

      <View style={styles.confirm}>
        {error && (
          <Caption color={isPriceMoved(error) ? 'warn' : 'loss'} style={styles.center}>
            {error.message}
          </Caption>
        )}
        <Button
          label={label}
          variant={buying ? 'buy' : 'light'}
          disabled={shares === 0 || (fresh ? !fresh.possible : !data)}
          busy={isPending || !fresh}
          onPress={confirm}
        />
        <Caption style={styles.center}>
          Virtual coins · not real money. If the price moves over 2%, you’ll get a fresh quote.
        </Caption>
      </View>
    </>
  );
}

const QUOTE_HEIGHT = 136;

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  step: {
    width: sizes.field,
    height: sizes.field,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    borderWidth: sizes.hairline,
    borderColor: colors.line,
    backgroundColor: colors.ink,
  },
  count: { flex: 1, alignItems: 'center' },
  input: {
    ...type.counter,
    ...tabular,
    minWidth: sizes.checkCircle * 1.5,
    padding: 0,
    textAlign: 'center',
    color: colors.text,
  },
  presets: { flexDirection: 'row', gap: space[8] },
  grow: { flex: 1 },
  quote: { padding: space[16], borderRadius: radii.button, backgroundColor: colors.ink },
  lines: { gap: space[8], minHeight: QUOTE_HEIGHT },
  stale: { opacity: opacities.stale },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  total: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: space[12],
    borderTopWidth: sizes.hairline,
    borderTopColor: colors.line,
  },
  strong: { fontFamily: fonts.semibold },
  failed: {
    minHeight: QUOTE_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[12],
  },
  confirm: { gap: space[12] },
  center: { textAlign: 'center' },
});
