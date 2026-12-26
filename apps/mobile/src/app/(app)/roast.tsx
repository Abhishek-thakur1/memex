import { Header, Screen, StateView } from '@/ui';

// TODO(brick-8): the roast itself. It is written on the server, never in the app.
export default function RoastScreen() {
  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Roast my portfolio" />
      <StateView
        icon="streak"
        title="Still heating up"
        note="Soon you’ll get an honest, unkind review of your holdings here."
      />
    </Screen>
  );
}
