import { StyleSheet, View } from 'react-native';
import { AvatarColor } from '@memex/shared';
import { avatarColors, colors, radii, sizes, space } from '@/theme';
import { Avatar, haptics, Label, PressableScale, TextField } from '@/ui';
import { useNameCheck } from '../hooks';

type Props = {
  name: string;
  onName: (name: string) => void;
  color: AvatarColor;
  onColor: (color: AvatarColor) => void;
  check: ReturnType<typeof useNameCheck>;
};

function describe(name: string, check: Props['check']) {
  if (check.answer?.available) return { hint: `✓ @${name} is available`, tone: 'good' as const };
  if (check.answer) return { hint: `@${name} is taken.`, tone: 'bad' as const };
  if (check.failed) return { hint: 'Couldn’t check that name.', tone: 'bad' as const };
  if (check.waiting) return { hint: 'Checking…', tone: 'plain' as const };
  return {
    hint: '3 to 20 characters: small letters, numbers, underscores',
    tone: name.length >= 3 ? ('bad' as const) : ('plain' as const),
  };
}

/** Avatar colour and trader name, for the first setup and for editing later. */
export function ProfileFields({ name, onName, color, onColor, check }: Props) {
  const suggestion = check.answer?.suggestion;
  return (
    <>
      <View style={styles.avatarRow}>
        <Avatar name={name || 'M'} color={color} size={sizes.avatarLarge} />
        <View style={styles.colors} accessibilityRole="radiogroup">
          {AvatarColor.options.map((c) => (
            <PressableScale
              key={c}
              accessibilityRole="radio"
              accessibilityLabel={`Avatar colour ${c}`}
              accessibilityState={{ checked: c === color }}
              style={styles.target}
              onPress={() => {
                haptics.selection();
                onColor(c);
              }}
            >
              <View
                style={[
                  styles.color,
                  { backgroundColor: avatarColors[c] },
                  c === color && styles.picked,
                ]}
              />
            </PressableScale>
          ))}
        </View>
      </View>
      <View style={styles.name}>
        <TextField
          label="Trader name"
          prefix="@"
          placeholder="dalal_trader"
          value={name}
          onChangeText={(text) => onName(text.replace(/\s/g, '').toLowerCase())}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          maxLength={20}
          {...describe(name, check)}
        />
        {suggestion && (
          <PressableScale style={styles.link} onPress={() => onName(suggestion)}>
            <Label color="accent">Use @{suggestion}</Label>
          </PressableScale>
        )}
        {check.failed && (
          <PressableScale style={styles.link} onPress={check.retry}>
            <Label color="accent">Check again</Label>
          </PressableScale>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: space[16] },
  colors: { flex: 1, flexDirection: 'row', flexWrap: 'wrap' },
  target: {
    width: sizes.touch,
    height: sizes.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  color: { width: sizes.chip, height: sizes.chip, borderRadius: radii.pill },
  picked: { borderWidth: sizes.stroke, borderColor: colors.text },
  name: { gap: space[4] },
  link: { alignSelf: 'flex-start', minHeight: sizes.touch, justifyContent: 'center' },
});
