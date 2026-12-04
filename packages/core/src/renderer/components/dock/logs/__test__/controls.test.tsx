/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { act, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import userPreferencesStateInjectable from "../../../../../features/user-preferences/common/state.injectable";
import { getDiForUnitTesting } from "../../../../getDiForUnitTesting";
import { renderFor } from "../../../test-utils/renderFor";
import { LogControls } from "../controls";
import { LogTabViewModel } from "../logs-view-model";
import { dockerPod } from "./pod.mock";
import {
  createMockLogTabViewModel,
  getDefaultOnePodLogTabData,
  initializeDefaultLogViewerPreferences,
} from "./test-utils";

import type { UserEvent } from "@testing-library/user-event";

import type { UserPreferencesState } from "../../../../../features/user-preferences/common/state.injectable";
import type { DiRender } from "../../../test-utils/renderFor";
import type { TabId } from "../../dock/store";
import type { LogTabViewModelDependencies } from "../logs-view-model";
import type { LogTabData } from "../tab-store";

function getOnePodViewModel(
  tabId: TabId,
  userPreferencesState: UserPreferencesState,
  logTabData: Partial<LogTabData>,
  deps: Partial<LogTabViewModelDependencies> = {},
): LogTabViewModel {
  const selectedPod = dockerPod;

  return createMockLogTabViewModel(tabId, userPreferencesState, {
    getLogTabData: () => getDefaultOnePodLogTabData(logTabData),
    getPodById: (id) => {
      if (id === selectedPod.getId()) {
        return selectedPod;
      }

      return undefined;
    },
    ...deps,
  });
}

describe("LogControls", () => {
  let render: DiRender;
  let user: UserEvent;
  let model: LogTabViewModel;
  let userPreferencesState: UserPreferencesState;

  beforeEach(() => {
    const di = getDiForUnitTesting();

    render = renderFor(di);
    user = userEvent.setup();
    userPreferencesState = di.inject(userPreferencesStateInjectable);
    initializeDefaultLogViewerPreferences(userPreferencesState);
    model = getOnePodViewModel("foobar", userPreferencesState, {
      showTimestamps: false,
      showPrevious: false,
      showWordWrap: true,
    });
  });

  it("updates the saved timestamp preference when toggled", async () => {
    render(<LogControls model={model} />);

    await user.click(await screen.findByText("Show timestamps"));

    expect(userPreferencesState.logViewerPreferences).toEqual({
      showTimestamps: true,
      showWordWrap: true,
      maxCombinedLogsPods: 20,
      refreshSeconds: 0,
    });
  });

  it("updates the saved word wrap preference when toggled", async () => {
    render(<LogControls model={model} />);

    await user.click(await screen.findByText("Word wrap"));

    expect(userPreferencesState.logViewerPreferences).toEqual({
      showTimestamps: false,
      showWordWrap: false,
      maxCombinedLogsPods: 20,
      refreshSeconds: 0,
    });
  });

  it("updates only the tab data (not the saved preference) before reloading logs", async () => {
    const setLogTabData = vi.fn();

    model = getOnePodViewModel(
      "foobar",
      userPreferencesState,
      { showTimestamps: false, showPrevious: false, showWordWrap: true },
      { setLogTabData },
    );

    const reloadLogsSpy = vi.spyOn(model, "reloadLogs");

    render(<LogControls model={model} />);

    await user.click(await screen.findByText("Show previous terminated container"));

    expect(setLogTabData).toHaveBeenCalledWith("foobar", expect.objectContaining({ showPrevious: true }));

    // The previous-container choice must not be persisted as a global default.
    expect(userPreferencesState.logViewerPreferences).toEqual({
      showTimestamps: false,
      showWordWrap: true,
      maxCombinedLogsPods: 20,
      refreshSeconds: 0,
    });
    expect(reloadLogsSpy).toHaveBeenCalledTimes(1);
  });

  describe("refresh slider", () => {
    const getSlider = () => screen.getByRole("slider", { name: "Refresh interval" });

    it("is live without a saved preference", () => {
      userPreferencesState.logViewerPreferences = {} as UserPreferencesState["logViewerPreferences"];
      render(<LogControls model={model} />);

      expect(screen.getByText("Live")).toBeInTheDocument();
      expect(getSlider()).toHaveAttribute("aria-valuetext", "Live");
      expect(getSlider()).toHaveAttribute("aria-valuemax", "60");
    });

    it("saves a change made with the keyboard, for all the tabs", async () => {
      const setLogTabData = vi.fn();

      model = getOnePodViewModel("foobar", userPreferencesState, {}, { setLogTabData });
      render(<LogControls model={model} />);
      act(() => getSlider().focus());
      await user.keyboard("{ArrowRight}{ArrowRight}");

      expect(screen.getByText("Every 2 s")).toBeInTheDocument();
      expect(userPreferencesState.logViewerPreferences).toEqual({
        showTimestamps: false,
        showWordWrap: true,
        maxCombinedLogsPods: 20,
        refreshSeconds: 2,
      });
      expect(setLogTabData).not.toHaveBeenCalled();
    });

    it("shows the value while it is dragged, and saves it once the drag ends", () => {
      const { container } = render(<LogControls model={model} />);
      const root = container.querySelector(".Slider") as HTMLElement;

      // A track of 10px per second.
      root.getBoundingClientRect = () => new DOMRect(0, 0, 600, 4);
      root.setPointerCapture = vi.fn();
      root.hasPointerCapture = () => false;

      fireEvent.pointerDown(root, { pointerId: 1, button: 0, buttons: 1, clientX: 100 });
      fireEvent.pointerMove(document, { pointerId: 1, buttons: 1, clientX: 300 });

      expect(screen.getByText("Every 30 s")).toBeInTheDocument();
      expect(userPreferencesState.logViewerPreferences.refreshSeconds).toBe(0);

      fireEvent.pointerUp(document, { pointerId: 1, buttons: 0, clientX: 300 });

      expect(userPreferencesState.logViewerPreferences.refreshSeconds).toBe(30);
    });

    it("is disabled for the log of the previous container, which is finished", () => {
      model = getOnePodViewModel("foobar", userPreferencesState, { showPrevious: true });
      render(<LogControls model={model} />);

      expect(getSlider()).toBeDisabled();
    });
  });
});
