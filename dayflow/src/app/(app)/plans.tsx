import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { PlanChooser } from '@/components/plans/Chooser';
import { UpgradeIntro } from '@/components/plans/Intro';
import { Header, Screen } from '@/components/ui';
import { PLUS_FEATURES, type PlusFeature } from '@/config/plans';
import { useTrack } from '@/services/usage';
import { usePlan } from '@/state/session';

export default function Plans() {
  const { feature } = useLocalSearchParams<{ feature?: PlusFeature }>();
  const plan = usePlan();
  const track = useTrack();
  useEffect(() => { track('upgradeViewed'); }, [track]);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen>
      <Header title="Plans" back />
      <PlanChooser
        intro={<UpgradeIntro feature={feature && PLUS_FEATURES[feature] ? feature : undefined} />}
        freeAction={{ title: plan.plus ? 'Done' : 'Keep using Free', onPress: close }}
      />
    </Screen>
  );
}
