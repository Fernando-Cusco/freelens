/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Copyright (c) OpenLens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getInjectable } from "@ogre-tools/injectable";
import { clampLogRefreshSeconds } from "../../../../features/user-preferences/common/preferences-helpers";
import userPreferencesStateInjectable from "../../../../features/user-preferences/common/state.injectable";
import callForLogsInjectable from "./call-for-logs.injectable";
import followLogsInjectable from "./follow-logs.injectable";
import { LogStore } from "./store";

const logStoreInjectable = getInjectable({
  id: "log-store",

  instantiate: (di) => {
    const userPreferencesState = di.inject(userPreferencesStateInjectable);

    return new LogStore({
      callForLogs: di.inject(callForLogsInjectable),
      followLogs: di.inject(followLogsInjectable),
      getRefreshSeconds: () => clampLogRefreshSeconds(userPreferencesState.logViewerPreferences?.refreshSeconds),
    });
  },
});

export default logStoreInjectable;
