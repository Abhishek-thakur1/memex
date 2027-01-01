import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { buyCost, MAX_SHARES, maxBuy, priceAt, sellValue, type TradeSide } from '@memex/shared';
import { usePortfolio } from '@/features/portfolio/hooks';
import { coins, plainPct } from '@/lib/format';
import { colors, fonts, radii, sizes, space, tabular, type } from '@/theme';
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
  Title,
  type IconName,
} from '@/ui';
import { isPriceMoved, usePlaceTrade, useQuote } from '../hooks';

const PRESETS = [10, 50, 100];
const MAX_DIGITS = String(MAX_SHARES).length;

type Props = {
  memeId: string;
  title: string;
  /** Shares out, as the meme's page last heard. The sheet's own quote may be newer. */
  supply: number;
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

function Contents({ memeId, title, supply: known, side, owned }: Props) {
  const buying = side === 'buy';
  const [shares, setShares] = useState(buying ? 50 : Math.min(50, owned));
  const balance = usePortfolio().data?.coins;
  const quote = useQuote(memeId, side, shares, known);
  const { trade, isPending, error } = usePlaceTrade();

  // The figures follow your finger because the app knows the curve too. The server's quote says
  // which supply they should start from, and nothing can be confirmed before it has answered.
  const supply = quote.data?.supply ?? known;
  const max = buying ? maxBuy(supply, balance ?? 0) : Math.min(owned, MAX_SHARES);
  const possible = buying && balance === undefined ? undefined : shares <= max;
  const ready = quote.data !== undefined && possible !== undefined;

  // More than you own can't be priced: the curve doesn't go below zero shares.
  const priced = shares > 0 && (buying || shares <= Math.min(owned, supply));
  const amount = !priced ? 0 : buying ? buyCost(supply, shares) : sellValue(supply, shares);
  const after = priceAt(buying ? supply + shares : supply - shares);
  const impact = (after / priceAt(supply) - 1) * 100;

  let label = buying ? 'Confirm buy' : 'Confirm sell';
  if (isPending) label = buying ? 'Buying…' : 'Selling…';
  else if (shares === 0) label = 'Enter how many shares';
  else if (possible === false) label = buying ? 'Not enough coins' : `You own ${owned}`;

  const confirm = () => {
    if (!ready || !possible) return;
    trade({ memeId, side, shares, amount }, (receipt) =>
      router.push({ pathname: '/trade/[id]', params: { id: receipt.trade.id } }),
    );
  };

  return (
    <>
      <View>
        <Title accessibilityRole="header">{buying ? 'Buy shares' : 'Sell shares'}</Title>
        <Caption numberOfLines={1}>
          {title} · {coins(priceAt(supply))} / share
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
            onChangeText={(text) =>
              setShares(Math.min(MAX_SHARES, Number(text.replace(/\D/g, ''))))
            }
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
          onPress={() => setShares((n) => Math.min(MAX_SHARES, n + 1))}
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
          selected={shares === max && !PRESETS.includes(max)}
          disabled={!max}
          style={styles.grow}
          onPress={() => setShares(max)}
        />
      </View>

      <View style={styles.quote}>
        {quote.isError && !quote.isFetching && possible !== false ? (
          <View style={styles.failed}>
            <Body color="text2">Couldn’t get a quote.</Body>
            <Button
              label="Try again"
              variant="secondary"
              compact
              onPress={() => void quote.refetch()}
            />
          </View>
        ) : (
          <View style={styles.lines}>
            <Line label="Avg price">{priced ? coins(amount / shares) : '–'}</Line>
            <Line label="Price impact">{priced ? plainPct(impact) : '–'}</Line>
            <Line label="Balance after">
              {priced && possible && balance !== undefined
                ? coins(buying ? balance - amount : balance + amount)
                : '–'}
            </Line>
            <View style={styles.total}>
              <Body style={styles.strong}>{buying ? 'Total' : 'You get'}</Body>
              <Num variant="body" style={styles.strong}>
                {priced ? `${coins(amount)} coins` : '–'}
              </Num>
            </View>
          </View>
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
          disabled={shares === 0 || possible === false}
          busy={isPending || (shares > 0 && !ready)}
          onPress={confirm}
        />
        <Caption style={styles.center}>
          Virtual coins · not real money. If the price moves over 1%, you’ll review the new total
          first.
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
