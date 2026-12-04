/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { observer } from "mobx-react";
import { useState } from "react";
import { maxLogRefreshSeconds } from "../../../../features/user-preferences/common/preferences-helpers";
import { Slider } from "../../slider";
import styles from "./refresh-slider.module.scss";

import type { LogTabViewModel } from "./logs-view-model";

export interface LogRefreshSliderProps {
  model: LogTabViewModel;
  disabled: boolean;
}

export const LogRefreshSlider = observer(({ model, disabled }: LogRefreshSliderProps) => {
  // The value under the thumb while it is dragged. It is applied only on
  // release, so that the streams do not restart at every step on the way.
  const [dragged, setDragged] = useState<number>();
  const seconds = dragged ?? model.refreshSeconds.get();
  const label = seconds === 0 ? "Live" : `Every ${seconds} s`;

  return (
    <div className={styles.refresh}>
      <Slider
        className={styles.slider}
        max={maxLogRefreshSeconds}
        value={seconds}
        disabled={disabled}
        onChange={(_event, value) => setDragged(value)}
        onChangeCommitted={(_event, value) => {
          setDragged(undefined);
          model.setRefreshSeconds(value);
        }}
        aria-label="Refresh interval"
        aria-valuetext={label}
      />
      <span className={styles.label}>{label}</span>
    </div>
  );
});
