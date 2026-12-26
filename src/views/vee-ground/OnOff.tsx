'use client';

import OnOff from '@/components/OnOff';
import { useBoundVeeStore } from '@/stores/veeStore';
// import { shallow } from 'zustand/shallow';

const VeeOnOff = () => {
  const { isOn, setSwitch } = useBoundVeeStore(
    (state) => ({
      // count: state.count,
      isOn: state.isOn,
      setSwitch: state.setSwitch,
    }),
    // shallow,
  );

  return <OnOff isOn={isOn} setSwitch={setSwitch} />;
};

export default VeeOnOff;
