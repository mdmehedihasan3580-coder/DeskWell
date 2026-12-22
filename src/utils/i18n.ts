import type { Language } from '../types';

export interface Translations {
  brandName: string;
  nav: {
    dashboard: string;
    reminders: string;
    timeline: string;
    apps: string;
    screentime: string;
    history: string;
    settings: string;
  };
  topbar: {
    pause: string;
    resume: string;
    pausedStatus: string;
    dndActive: string;
    secondaryTabNotice: string;
    takeControl: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    screenTimeToday: string;
    activeTime: string;
    idleTime: string;
    breakTime: string;
    limitWarningTitle: string;
    limitWarningBody: string;
    nextReminders: string;
    noEnabledReminders: string;
    pausedLabel: string;
    outsideHours: string;
    dndOn: string;
    dueNow: string;
    inLabel: string;
    progressTitle: string;
    waterLabel: string;
    standLabel: string;
    eyeLabel: string;
    healthScoreLabel: string;
    glassesUnit: string;
    timesUnit: string;
    mlUnit: string;
    scoreSubtitle: string;
    quickActionsTitle: string;
    drankWater: string;
    stoodUp: string;
    startBreak: string;
    tipTitle: string;
    nextTip: string;
    waterLoggedToast: string;
    standLoggedToast: string;
    trackingPausedToast: string;
    trackingResumedToast: string;
    viewTimeline: string;
    manageReminders: string;
    greetingMorning: string;
    greetingAfternoon: string;
    greetingEvening: string;
    miniTimelineTitle: string;
    tapGlassHint: string;
    shortcutHint: string;
    dailySummaryLabel: string;
    quickDndOn: string;
    quickDndOff: string;
    snoozedTag: string;
    undo: string;
    undoneToast: string;
    moodTitle: string;
    moodFresh: string;
    moodOkay: string;
    moodTired: string;
    moodTiredHint: string;
    moodSavedHint: string;
    eyeLoggedToast: string;
    pcUptimeLabel: string;
    limitProgressLabel: string;
    focusTitle: string;
    focusSubtitle: string;
    focusStart: string;
    focusPause: string;
    focusReset: string;
    focusComplete: string;
    focusBreakBtn: string;
    focusMinutesShort: string;
    waterGoalHitToast: string;
    nightGuardActiveBadge: string;
    standGoalHitToast: string;
    eyeGoalHitToast: string;
    quickEyeBreakLabel: string;
  };
  reminders: {
    title: string;
    subtitle: string;
    addCustom: string;
    builtInTitle: string;
    customTitle: string;
    noCustomYet: string;
    everyMinutes: string;
    snoozeMinutes: string;
    breakSeconds: string;
    dailyGoal: string;
    glassSize: string;
    soundLabel: string;
    testSound: string;
    edit: string;
    delete: string;
    save: string;
    cancel: string;
    nameLabel: string;
    emojiLabel: string;
    intervalLabel: string;
    snoozeLabel: string;
    goalLabel: string;
    breakLengthLabel: string;
    createTitle: string;
    editTitle: string;
    presetsTitle: string;
    presetPosture: string;
    presetTea: string;
    presetLunch: string;
    presetWrist: string;
    presetWindDown: string;
    smartRulesTitle: string;
    workingHoursLabel: string;
    workingHoursDesc: string;
    startTime: string;
    endTime: string;
    idleResetNote: string;
    dndTitle: string;
    dndDesc: string;
    dnd30m: string;
    dnd1h: string;
    dndTomorrow: string;
    dndOff: string;
    dndUntil: string;
    stretchGuideTitle: string;
    recentLogTitle: string;
    noEventsYet: string;
    actionDone: string;
    actionSnoozed: string;
    actionSkipped: string;
    triggerNow: string;
    deleteConfirmTitle: string;
    deleteConfirmBody: string;
    soundOptions: {
      chime: string;
      bell: string;
      soft: string;
      none: string;
    };
  };
  reminderModal: {
    mergedTitle: string;
    done: string;
    snooze5: string;
    snooze10: string;
    skip: string;
    startGuidedBreak: string;
    eyeRuleHint: string;
    stretchHint: string;
    breakTitle: string;
    breakMessageEye: string;
    breakMessageStretch: string;
    breakMessageDefault: string;
    finishEarly: string;
    breakComplete: string;
    remaining: string;
    breatheIn: string;
    breatheOut: string;
    doneConfirmTitle: string;
    doneConfirmSub: string;
    waterHint: string;
    standHint: string;
  };
  timeline: {
    title: string;
    subtitle: string;
    today: string;
    prevDay: string;
    nextDay: string;
    legendActive: string;
    legendIdle: string;
    legendBreak: string;
    legendOff: string;
    firstActivity: string;
    lastActivity: string;
    totalActive: string;
    longestStreak: string;
    limitExceeded: string;
    limitStatusOk: string;
    noSessionsTitle: string;
    noSessionsBody: string;
    loadDemoPrompt: string;
    sessionsTableTitle: string;
    filterAll: string;
    colStart: string;
    colEnd: string;
    colDuration: string;
    colType: string;
    typeActive: string;
    typeIdle: string;
    typeBreak: string;
    tapToInspect: string;
    dayHabitsTitle: string;
    zoomIn: string;
    zoomOut: string;
    resetZoom: string;
    zoomHint: string;
    jumpToSession: string;
    modeSelect: string;
    modePan: string;
    selectionTitle: string;
    selectionTotal: string;
    selectionMinutes: string;
    selectionOff: string;
    selectionSegments: string;
    selectionZoomBtn: string;
    selectionClearBtn: string;
    tagPlaceholder: string;
    saveTagBtn: string;
    savedTagsTitle: string;
    deleteTag: string;
    exportSelectionCsv: string;
    exportSelectionHtml: string;
    exportLabel: string;
  };
  apps: {
    title: string;
    subtitle: string;
    prevDay: string;
    nextDay: string;
    today: string;
    liveNow: string;
    trackingOn: string;
    trackingOff: string;
    titlesOn: string;
    titlesOff: string;
    desktopNoteTitle: string;
    desktopNoteBody: string;
    totalAppTime: string;
    appsUsed: string;
    topApp: string;
    longestSession: string;
    breakdownTitle: string;
    chartTitle: string;
    dayStripTitle: string;
    sessionsTitle: string;
    searchPlaceholder: string;
    filterAllApps: string;
    clearFilter: string;
    sortNewest: string;
    sortOldest: string;
    sortLongest: string;
    colApp: string;
    colStart: string;
    colEnd: string;
    colDuration: string;
    sessionsCount: string;
    firstActive: string;
    lastActive: string;
    noDataTitle: string;
    noDataBody: string;
    loadDemo: string;
    addManual: string;
    manualTitle: string;
    manualAppPlaceholder: string;
    manualWindowPlaceholder: string;
    manualStart: string;
    manualEnd: string;
    manualSave: string;
    manualCancel: string;
    manualInvalid: string;
    clearDay: string;
    clearDayConfirm: string;
    deleteSession: string;
    ofDay: string;
    focusRatioTitle: string;
    productiveLabel: string;
    otherLabel: string;
    categoryLabel: string;
    categories: {
      creative: string;
      coding_ai: string;
      communication: string;
      browser: string;
      entertainment: string;
      utility: string;
    };
    limitLabel: string;
    noLimit: string;
    limitMinutesUnit: string;
    limitExceededBadge: string;
    limitReachedToast: string;
    limitUsedOf: string;
    limitCustomPlaceholder: string;
    exportReportCsv: string;
    exportReportHtml: string;
    weeklyTitle: string;
    modeScreenTime: string;
    modePcOnTime: string;
    modeAppTime: string;
    weeklyTotalLabel: string;
    weeklyAvgLabel: string;
    weeklyNoAppsDay: string;
    weeklyHourUnit: string;
    weeklyLimitTooltip: string;
    weeklyTodayTag: string;
    weeklyBackToToday: string;
    weeklyMostUsedBadge: string;
    weeklySetLimitLabel: string;
  };
  screenTime: {
    title: string;
    subtitle: string;
    emptyNotice: string;
    loadDemo: string;
  };
  history: {
    title: string;
    subtitle: string;
    weekly: string;
    monthly: string;
    screenTimeChart: string;
    waterChart: string;
    standChart: string;
    streaksTitle: string;
    waterStreak: string;
    standStreak: string;
    daysUnit: string;
    goalLabel: string;
    badgesTitle: string;
    insightsTitle: string;
    insightLessSat: string;
    insightMoreSat: string;
    insightSameSat: string;
    insightNoCompare: string;
    insightAvgSummary: string;
    dataControlsTitle: string;
    exportCsv: string;
    exportJson: string;
    importJson: string;
    exportWeeklyCard: string;
    weeklyCardDownloaded: string;
    importChoiceTitle: string;
    importChoiceBody: string;
    importMergeBtn: string;
    importReplaceBtn: string;
    importMergeSuccess: string;
    clearAll: string;
    clearConfirmTitle: string;
    clearConfirmBody: string;
    importSuccess: string;
    importError: string;
    clearedToast: string;
    emptyChartsTitle: string;
    emptyChartsBody: string;
    activeHours: string;
    idleHours: string;
    glasses: string;
    standUps: string;
    compareTitle: string;
    compareThisWeek: string;
    compareLastWeek: string;
    compareActiveTime: string;
    compareWater: string;
    compareStands: string;
    compareEyeBreaks: string;
    compareScore: string;
    compareTopAppsTitle: string;
    compareNoApps: string;
    badges: {
      water_streak_7: { title: string; desc: string };
      stand_streak_5: { title: string; desc: string };
      early_bird: { title: string; desc: string };
      eye_saver: { title: string; desc: string };
      hydration_hero: { title: string; desc: string };
      consistent_balance: { title: string; desc: string };
    };
  };
  settings: {
    title: string;
    subtitle: string;
    appearanceTitle: string;
    languageLabel: string;
    bengaliNumeralsLabel: string;
    bengaliNumeralsDesc: string;
    themeLabel: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    soundTitle: string;
    defaultSoundLabel: string;
    volumeLabel: string;
    muteAllLabel: string;
    previewSound: string;
    ambientSoundsLabel: string;
    ambientSoundsDesc: string;
    previewWaterSound: string;
    previewEyeSound: string;
    desktopPopupNotifNote: string;
    notificationsTitle: string;
    notifGranted: string;
    notifDenied: string;
    notifDefault: string;
    notifUnsupported: string;
    enableNotif: string;
    testNotif: string;
    trackingTitle: string;
    idleThresholdLabel: string;
    idleThresholdDesc: string;
    minutesUnit: string;
    hoursUnit: string;
    screenLimitToggle: string;
    screenLimitHoursLabel: string;
    goalsTitle: string;
    waterGoalLabel: string;
    glassSizeLabel: string;
    standGoalLabel: string;
    eyeGoalLabel: string;
    dataTitle: string;
    loadDemoBtn: string;
    loadDemoDesc: string;
    demoLoadedToast: string;
    resetDefaultsBtn: string;
    resetDefaultsDesc: string;
    resetConfirmTitle: string;
    resetConfirmBody: string;
    restartOnboarding: string;
    advancedTitle: string;
    advancedDesc: string;
    showAdvanced: string;
    hideAdvanced: string;
    desktopAutoStartTitle: string;
    desktopAutoStartLabel: string;
    desktopAutoStartDesc: string;
    desktopIdleActiveNote: string;
    desktopGuideTitle: string;
    desktopGuideDesc: string;
    desktopPoints: {
      wrapperTitle: string;
      wrapperDesc: string;
      uptimeTitle: string;
      uptimeDesc: string;
      trayTitle: string;
      trayDesc: string;
      autostartTitle: string;
      autostartDesc: string;
    };
    backupSectionTitle: string;
    backupSectionDesc: string;
    keepBackupBtn: string;
    keepBackupSavedToast: string;
    importDataBtn: string;
    importDataDesc: string;
    importDataError: string;
    uninstallSectionTitle: string;
    uninstallSectionDesc: string;
    uninstallBtn: string;
    uninstallModalTitle: string;
    uninstallModalBody: string;
    uninstallWithBackupBtn: string;
    uninstallDeleteAllBtn: string;
    uninstallErrorMsg: string;
    nightGuardTitle: string;
    nightGuardDesc: string;
    nightGuardToggle: string;
    nightGuardStart: string;
    nightGuardEnd: string;
    nightGuardEyeInterval: string;
    nightGuardActiveNow: string;
  };
  onboarding: {
    stepOf: string;
    welcomeTitle: string;
    welcomeBadge: string;
    welcomeDesc: string;
    welcomeHighlight1: string;
    welcomeHighlight2: string;
    welcomeHighlight3: string;
    welcomeToast: string;
    importBackupHint: string;
    importBackupBtn: string;
    chooseLangLabel: string;
    storageTitle: string;
    storageDesc: string;
    storageCurrentLabel: string;
    storageCustomBadge: string;
    storageDefaultBadge: string;
    storageFreeSpace: string;
    storageChooseBtn: string;
    storageOpenBtn: string;
    storageResetBtn: string;
    storageRestartHint: string;
    storageExistingReusedHint: string;
    storageRestartBtn: string;
    storageWebNote: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    notifWhy: string;
    allowNotif: string;
    notifAllowedMsg: string;
    notifDeniedMsg: string;
    back: string;
    next: string;
    finish: string;
    skipForNow: string;
  };
  common: {
    close: string;
    confirm: string;
    cancel: string;
    enabled: string;
    disabled: string;
    on: string;
    off: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brandName: 'DeskWell',
    nav: {
      dashboard: 'Dashboard',
      reminders: 'Reminders',
      timeline: 'Timeline',
      apps: 'Apps',
      screentime: 'Screen time',
      history: 'History',
      settings: 'Settings',
    },
    topbar: {
      pause: 'Pause',
      resume: 'Resume',
      pausedStatus: 'Tracking paused',
      dndActive: 'DND active',
      secondaryTabNotice: 'Another DeskWell tab is actively tracking time so sessions do not double-count.',
      takeControl: 'Track in this tab',
    },
    dashboard: {
      title: 'Today at your desk',
      subtitle: 'Live screen time, upcoming reminders, and daily habit progress.',
      screenTimeToday: 'Screen time today',
      activeTime: 'Active time',
      idleTime: 'Idle time',
      breakTime: 'Break time',
      limitWarningTitle: 'Daily screen-time limit reached',
      limitWarningBody: 'You have passed your daily target of {hours} hours of active screen time. Consider wrapping up or taking a longer walk.',
      nextReminders: 'Next reminders',
      noEnabledReminders: 'All reminders are currently disabled. Enable one from the Reminders page.',
      pausedLabel: 'Paused',
      outsideHours: 'Outside working hours',
      dndOn: 'Do not disturb',
      dueNow: 'Due now',
      inLabel: 'in',
      progressTitle: 'Daily progress',
      waterLabel: 'Water intake',
      standLabel: 'Stand-ups',
      eyeLabel: 'Eye breaks',
      healthScoreLabel: 'Health score',
      glassesUnit: 'glasses',
      timesUnit: 'times',
      mlUnit: 'ml',
      scoreSubtitle: 'Based on completed vs. skipped reminders',
      quickActionsTitle: 'Quick actions',
      drankWater: 'I drank water',
      stoodUp: 'I stood up',
      startBreak: 'Start break now',
      tipTitle: 'Tip of the moment',
      nextTip: 'Another tip',
      waterLoggedToast: 'Water logged! Nice job staying hydrated.',
      standLoggedToast: 'Stand-up logged! Keep your body moving.',
      trackingPausedToast: 'Tracking paused. Timers are frozen.',
      trackingResumedToast: 'Tracking resumed.',
      viewTimeline: 'View timeline',
      manageReminders: 'Manage reminders',
      greetingMorning: 'Good morning',
      greetingAfternoon: 'Good afternoon',
      greetingEvening: 'Good evening',
      miniTimelineTitle: 'Today’s rhythm',
      tapGlassHint: 'Tap a glass to log',
      shortcutHint: 'Shortcuts: W water · S stand · B break · P pause',
      dailySummaryLabel: 'Daily focus',
      quickDndOn: 'Focus 30m',
      quickDndOff: 'End DND',
      snoozedTag: 'Snoozed',
      undo: 'Undo',
      undoneToast: 'Action undone.',
      moodTitle: 'How are you feeling?',
      moodFresh: 'Fresh',
      moodOkay: 'Good',
      moodTired: 'Tired',
      moodTiredHint: 'Try a 2-min break or drink some water.',
      moodSavedHint: 'Checked in for today.',
      eyeLoggedToast: 'Eye break logged! Great care for your eyes.',
      pcUptimeLabel: 'PC on',
      limitProgressLabel: 'Daily limit',
      focusTitle: 'Focus session',
      focusSubtitle: 'Calm offline timer with gentle completion chime.',
      focusStart: 'Start focus',
      focusPause: 'Pause',
      focusReset: 'Reset',
      focusComplete: 'Focus session complete! Time for a short break.',
      focusBreakBtn: 'Start 5m break',
      focusMinutesShort: 'm',
      waterGoalHitToast: 'Daily water goal reached! Amazing consistency.',
      nightGuardActiveBadge: 'Night eye-guard active',
      standGoalHitToast: 'Daily stand-up goal reached! Keep feeling energized.',
      eyeGoalHitToast: 'Daily eye-rest goal reached! Your eyes thank you.',
      quickEyeBreakLabel: 'Start 20s eye rest',
    },
    reminders: {
      title: 'Reminders',
      subtitle: 'Customize intervals, sounds, smart working rules, and custom habits.',
      addCustom: 'New reminder',
      builtInTitle: 'Built-in reminders',
      customTitle: 'Custom reminders',
      noCustomYet: 'Create personal reminders like "Check posture", "Fix shoulders", or "Afternoon tea".',
      everyMinutes: 'Every {m} min',
      snoozeMinutes: 'Snooze {m} min',
      breakSeconds: '{s}s break',
      dailyGoal: 'Goal: {g}/day',
      glassSize: '{ml} ml / glass',
      soundLabel: 'Sound',
      testSound: 'Preview',
      edit: 'Edit',
      delete: 'Delete',
      save: 'Save reminder',
      cancel: 'Cancel',
      nameLabel: 'Reminder name',
      emojiLabel: 'Emoji',
      intervalLabel: 'Interval (minutes)',
      snoozeLabel: 'Default snooze (minutes)',
      goalLabel: 'Daily goal',
      breakLengthLabel: 'Break length (seconds)',
      createTitle: 'Create custom reminder',
      editTitle: 'Edit reminder',
      presetsTitle: 'Quick templates',
      presetPosture: 'Posture check',
      presetTea: 'Afternoon tea',
      presetLunch: 'Lunch break',
      presetWrist: 'Wrist relax',
      presetWindDown: 'Night wind-down',
      smartRulesTitle: 'Smart rules',
      workingHoursLabel: 'Respect working hours',
      workingHoursDesc: 'Silence reminders outside your scheduled workday.',
      startTime: 'Start',
      endTime: 'End',
      idleResetNote: 'Idle auto-reset is active: if you are away longer than a reminder interval, its countdown automatically resets because you already took a break.',
      dndTitle: 'Do not disturb',
      dndDesc: 'Temporarily pause all reminder popups and sounds.',
      dnd30m: '30 min',
      dnd1h: '1 hour',
      dndTomorrow: 'Until tomorrow',
      dndOff: 'Turn off',
      dndUntil: 'Active until {time}',
      stretchGuideTitle: 'Simple desk stretches',
      recentLogTitle: 'Recent reminder activity',
      noEventsYet: 'Completed, snoozed, and skipped reminders will appear here.',
      actionDone: 'Done',
      actionSnoozed: 'Snoozed',
      actionSkipped: 'Skipped',
      triggerNow: 'Test now',
      deleteConfirmTitle: 'Delete custom reminder?',
      deleteConfirmBody: 'This will remove "{name}" and stop future alerts for it.',
      soundOptions: {
        chime: 'Gentle chime',
        bell: 'Warm bell',
        soft: 'Soft pulse',
        none: 'Silent',
      },
    },
    reminderModal: {
      mergedTitle: 'Time for a quick check-in',
      done: 'Done',
      snooze5: 'Snooze 5 min',
      snooze10: 'Snooze 10 min',
      skip: 'Skip',
      startGuidedBreak: 'Start break timer',
      eyeRuleHint: 'Look at something 20 feet (6 meters) away for 20 seconds and blink slowly.',
      stretchHint: 'Follow a gentle stretch below to release neck, shoulder, and wrist tension.',
      breakTitle: 'Enjoy your break',
      breakMessageEye: 'Rest your eyes on a distant object and let your focus soften.',
      breakMessageStretch: 'Unwind your shoulders, roll your wrists, and breathe slowly.',
      breakMessageDefault: 'Step away from the screen for a moment and reset your posture.',
      finishEarly: 'Finish break',
      breakComplete: 'Break complete. Welcome back!',
      remaining: 'remaining',
      breatheIn: 'Breathe in slowly',
      breatheOut: 'Exhale gently',
      doneConfirmTitle: 'Done!',
      doneConfirmSub: 'Saved for today.',
      waterHint: 'Take a few slow sips to stay fresh and focused.',
      standHint: 'Stand up for a moment and stretch your legs.',
    },
    timeline: {
      title: 'Daily timeline',
      subtitle: 'See active work, idle pauses, breaks, and off-screen hours across the day.',
      today: 'Today',
      prevDay: 'Previous day',
      nextDay: 'Next day',
      legendActive: 'Active',
      legendIdle: 'Idle',
      legendBreak: 'Break',
      legendOff: 'Off / closed',
      firstActivity: 'First activity',
      lastActivity: 'Last activity',
      totalActive: 'Total active',
      longestStreak: 'Longest sitting streak',
      limitExceeded: 'Exceeded daily limit of {h}h',
      limitStatusOk: 'Within daily limit ({h}h)',
      noSessionsTitle: 'No activity recorded for this day',
      noSessionsBody: 'Keep DeskWell open while you work, or load sample data from Settings to inspect a full day.',
      loadDemoPrompt: 'Load demo data',
      sessionsTableTitle: 'Sessions',
      filterAll: 'All',
      colStart: 'Start time',
      colEnd: 'End time',
      colDuration: 'Duration',
      colType: 'Type',
      typeActive: 'Active',
      typeIdle: 'Idle',
      typeBreak: 'Break',
      tapToInspect: 'Tap or hover any bar to see exact times.',
      dayHabitsTitle: 'Habits on this day',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      resetZoom: 'Reset',
      zoomHint: 'Drag to select a range · Scroll to zoom · Middle-drag or Pan to move · Esc to clear',
      jumpToSession: 'Zoom to session',
      modeSelect: 'Select',
      modePan: 'Pan',
      selectionTitle: 'Selected range',
      selectionTotal: 'Total selected',
      selectionMinutes: '{m} min',
      selectionOff: 'Off / untracked',
      selectionSegments: '{n} sessions',
      selectionZoomBtn: 'Zoom to selection',
      selectionClearBtn: 'Clear',
      tagPlaceholder: 'Add note (e.g. Client Edit, Thumbnail)…',
      saveTagBtn: 'Save tag',
      savedTagsTitle: 'Saved tags & notes',
      deleteTag: 'Delete tag',
      exportSelectionCsv: 'CSV',
      exportSelectionHtml: 'Printable report',
      exportLabel: 'Export',
    },
    apps: {
      title: 'App usage',
      subtitle: 'See which apps were active, when each started, and exact durations down to the second.',
      prevDay: 'Previous day',
      nextDay: 'Next day',
      today: 'Today',
      liveNow: 'Active now',
      trackingOn: 'Tracking on',
      trackingOff: 'Tracking paused',
      titlesOn: 'Window titles on',
      titlesOff: 'Titles hidden',
      desktopNoteTitle: 'Automatic tracking runs in the DeskWell Desktop app',
      desktopNoteBody: 'Browsers cannot inspect other desktop apps for privacy. On Windows/macOS Desktop, DeskWell logs every active app automatically and stays 100% offline. Load demo data or log an entry below to preview.',
      totalAppTime: 'Total app time',
      appsUsed: 'Apps used',
      topApp: 'Most used app',
      longestSession: 'Longest session',
      breakdownTitle: 'Time per app',
      chartTitle: 'Top apps comparison',
      dayStripTitle: 'App switch timeline',
      sessionsTitle: 'Detailed app sessions',
      searchPlaceholder: 'Search app or window title…',
      filterAllApps: 'All apps',
      clearFilter: 'Clear filter',
      sortNewest: 'Newest',
      sortOldest: 'Oldest',
      sortLongest: 'Longest',
      colApp: 'App / window',
      colStart: 'Started',
      colEnd: 'Ended',
      colDuration: 'Duration',
      sessionsCount: '{n} sessions',
      firstActive: 'First',
      lastActive: 'Last',
      noDataTitle: 'No app activity recorded for this day',
      noDataBody: 'Keep the DeskWell Desktop app running to log active apps automatically, or preview with demo data.',
      loadDemo: 'Load demo data',
      addManual: 'Log app',
      manualTitle: 'Add manual app session',
      manualAppPlaceholder: 'App name (e.g. Premiere Pro, Chrome)',
      manualWindowPlaceholder: 'Window / project title (optional)',
      manualStart: 'Start time',
      manualEnd: 'End time',
      manualSave: 'Save session',
      manualCancel: 'Cancel',
      manualInvalid: 'Please enter an app name and ensure end time is after start time.',
      clearDay: 'Clear day',
      clearDayConfirm: 'Clear app logs for this day?',
      deleteSession: 'Delete session',
      ofDay: 'of active time',
      focusRatioTitle: 'Focus ratio',
      productiveLabel: 'Productive (Creative & Coding/AI)',
      otherLabel: 'Other / Entertainment',
      categoryLabel: 'Category',
      categories: {
        creative: 'Creative',
        coding_ai: 'Coding & AI',
        communication: 'Communication',
        browser: 'Browser',
        entertainment: 'Entertainment',
        utility: 'Utility',
      },
      limitLabel: 'Daily limit',
      noLimit: 'No limit',
      limitMinutesUnit: 'min',
      limitExceededBadge: 'Limit reached',
      limitReachedToast: '{app} reached your daily limit ({m} min).',
      limitUsedOf: '{used} / {limit}',
      limitCustomPlaceholder: 'Min',
      exportReportCsv: 'Export CSV',
      exportReportHtml: 'Work report (HTML)',
      weeklyTitle: 'Last 7 days overview',
      modeScreenTime: 'Screen time',
      modePcOnTime: 'PC on time',
      modeAppTime: 'App time',
      weeklyTotalLabel: '7-day total',
      weeklyAvgLabel: 'Daily avg',
      weeklyNoAppsDay: 'No apps were recorded on this day.',
      weeklyHourUnit: 'h',
      weeklyLimitTooltip: 'Set daily app limit',
      weeklyTodayTag: 'Today',
      weeklyBackToToday: 'Jump to today',
      weeklyMostUsedBadge: 'Top app',
      weeklySetLimitLabel: 'Daily limit',
    },
    screenTime: {
      title: 'Screen time',
      subtitle: 'Last 7 days including today — see how long your PC was on and which apps you used most each day.',
      emptyNotice: 'No screen time or app activity recorded in this 7-day window yet.',
      loadDemo: 'Load demo data',
    },
    history: {
      title: 'History & insights',
      subtitle: 'Track multi-day patterns, streaks, achievements, and data backups.',
      weekly: 'Weekly',
      monthly: 'Monthly',
      screenTimeChart: 'Screen time (hours)',
      waterChart: 'Water intake (glasses)',
      standChart: 'Stand-ups',
      streaksTitle: 'Current streaks',
      waterStreak: 'Water goal streak',
      standStreak: 'Stand-up goal streak',
      daysUnit: 'days',
      goalLabel: 'Goal',
      badgesTitle: 'Achievements',
      insightsTitle: 'Weekly summary',
      insightLessSat: 'You sat {pct}% less than last week ({thisH}h vs {lastH}h).',
      insightMoreSat: 'You sat {pct}% more than last week ({thisH}h vs {lastH}h).',
      insightSameSat: 'Your screen time matched last week ({thisH}h).',
      insightNoCompare: 'Keep using DeskWell for another week to unlock week-over-week sitting comparisons.',
      insightAvgSummary: 'Daily average this week: {water} glasses of water, {stand} stand-ups, and a health score of {score}.',
      dataControlsTitle: 'Backup & data management',
      exportCsv: 'Export CSV',
      exportJson: 'Export JSON',
      importJson: 'Import JSON',
      exportWeeklyCard: 'Save weekly card (PNG)',
      weeklyCardDownloaded: 'Weekly summary card saved as PNG.',
      importChoiceTitle: 'Import DeskWell backup',
      importChoiceBody: 'Choose whether to merge this backup with your current history or replace everything.',
      importMergeBtn: 'Merge with my data',
      importReplaceBtn: 'Replace everything',
      importMergeSuccess: 'Backup merged cleanly with your existing data.',
      clearAll: 'Clear all data',
      clearConfirmTitle: 'Clear all DeskWell data?',
      clearConfirmBody: 'This permanently deletes your sessions, reminders log, streaks, and daily history from this browser.',
      importSuccess: 'Backup imported successfully.',
      importError: 'Could not import that file. Make sure it is a valid DeskWell JSON backup.',
      clearedToast: 'All local data cleared.',
      emptyChartsTitle: 'Not enough history yet',
      emptyChartsBody: 'Charts fill in automatically as you use DeskWell, or load demo data to preview trends right away.',
      activeHours: 'Active',
      idleHours: 'Idle',
      glasses: 'Glasses',
      standUps: 'Stand-ups',
      compareTitle: 'This week vs last week',
      compareThisWeek: 'This week',
      compareLastWeek: 'Last week',
      compareActiveTime: 'Active time',
      compareWater: 'Water glasses',
      compareStands: 'Stand-ups',
      compareEyeBreaks: 'Eye breaks',
      compareScore: 'Avg score',
      compareTopAppsTitle: 'Biggest app usage changes',
      compareNoApps: 'Track apps on Desktop to compare weekly app shifts.',
      badges: {
        water_streak_7: {
          title: '7-day water streak',
          desc: 'Hit your daily water goal 7 days in a row.',
        },
        stand_streak_5: {
          title: '5-day movement streak',
          desc: 'Hit your stand-up goal 5 days in a row.',
        },
        early_bird: {
          title: 'Early bird',
          desc: 'Started an active desk session before 8:00 AM.',
        },
        eye_saver: {
          title: 'Eye saver',
          desc: 'Completed 25 eye rest breaks.',
        },
        hydration_hero: {
          title: 'Hydration hero',
          desc: 'Logged 50 total glasses of water.',
        },
        consistent_balance: {
          title: 'Steady balance',
          desc: 'Reached a health score of 85+ on 5 days.',
        },
      },
    },
    settings: {
      title: 'Settings',
      subtitle: 'Adjust appearance, alerts, tracking thresholds, daily goals, and desktop readiness.',
      appearanceTitle: 'Language & appearance',
      languageLabel: 'Language',
      bengaliNumeralsLabel: 'Use Bengali numerals',
      bengaliNumeralsDesc: 'Display digits like ১২৩৪ when Bengali language is active.',
      themeLabel: 'Theme',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeSystem: 'System',
      soundTitle: 'Sound & alerts',
      defaultSoundLabel: 'Default reminder sound',
      volumeLabel: 'Volume',
      muteAllLabel: 'Mute all sounds',
      previewSound: 'Play sound',
      ambientSoundsLabel: 'Soothing ambient effects',
      ambientSoundsDesc: 'Soft water pouring sound on water log and airy chime after eye rest breaks.',
      previewWaterSound: 'Water sound',
      previewEyeSound: 'Eye-rest chime',
      desktopPopupNotifNote: 'In the desktop app, reminders pop up centered over any open window even when minimized.',
      notificationsTitle: 'System notifications',
      notifGranted: 'Notifications are allowed. You will receive native desktop alerts when reminders fire.',
      notifDenied: 'Notifications are blocked in browser settings. DeskWell will show an in-app popup instead.',
      notifDefault: 'Enable desktop notifications so DeskWell can gently remind you even when minimized.',
      notifUnsupported: 'Your browser does not support Web Notifications. DeskWell will use in-app popups.',
      enableNotif: 'Allow notifications',
      testNotif: 'Send test alert',
      trackingTitle: 'Activity & screen-time limits',
      idleThresholdLabel: 'Idle threshold',
      idleThresholdDesc: 'Mark you idle after this many minutes without input.',
      minutesUnit: 'min',
      hoursUnit: 'hr',
      screenLimitToggle: 'Daily screen-time warning',
      screenLimitHoursLabel: 'Daily limit (hours)',
      goalsTitle: 'Daily goals',
      waterGoalLabel: 'Water goal (glasses)',
      glassSizeLabel: 'Glass size (ml)',
      standGoalLabel: 'Stand-up goal (times)',
      eyeGoalLabel: 'Eye break goal (times)',
      dataTitle: 'Data & reset',
      loadDemoBtn: 'Load demo data',
      loadDemoDesc: 'Populate 30 days of realistic sessions, water intake, and streaks to preview charts.',
      demoLoadedToast: 'Loaded 30 days of sample DeskWell data.',
      resetDefaultsBtn: 'Reset to defaults',
      resetDefaultsDesc: 'Restore default settings and reminder intervals without deleting your history.',
      resetConfirmTitle: 'Reset settings to defaults?',
      resetConfirmBody: 'Your theme, working hours, goals, and reminder intervals will revert to defaults. Your history stays intact.',
      restartOnboarding: 'Open setup wizard',
      advancedTitle: 'More options',
      advancedDesc: 'Idle timer, screen limit, demo data, reset, and desktop setup.',
      showAdvanced: 'Show more options',
      hideAdvanced: 'Hide options',
      desktopAutoStartTitle: 'Windows desktop app',
      desktopAutoStartLabel: 'Start automatically with PC',
      desktopAutoStartDesc: 'Opens quietly in the system tray when your computer turns on so tracking starts right away.',
      desktopIdleActiveNote: 'System-wide idle detection is active across all apps.',
      desktopGuideTitle: 'Packaging as a desktop app (Electron / Tauri)',
      desktopGuideDesc: 'DeskWell isolates storage behind a small adapter and uses timestamp math so it can be wrapped as a native desktop app with minimal changes.',
      desktopPoints: {
        wrapperTitle: '1. Wrapper setup',
        wrapperDesc: 'Point Electron BrowserWindow or Tauri webview at the built dist/ folder. No backend server is required.',
        uptimeTitle: '2. System uptime & idle',
        uptimeDesc: 'Replace useIdleDetector fallback with Electron powerMonitor.getSystemIdleTime() or Tauri system idle crate for OS-wide detection.',
        trayTitle: '3. Tray icon & background',
        trayDesc: 'Add a menu-bar / system-tray icon with quick Pause, Drink Water, and Open Dashboard actions while closing to tray.',
        autostartTitle: '4. Auto-start on boot',
        autostartDesc: 'Use app.setLoginItemSettings() in Electron or tauri-plugin-autostart to start DeskWell automatically on sign-in.',
      },
      backupSectionTitle: 'Backup & Restore',
      backupSectionDesc: 'Save a single backup file anywhere on your PC before updating or uninstalling. Import it anytime in a newer version to restore all your data.',
      keepBackupBtn: 'Keep for backup',
      keepBackupSavedToast: 'Backup file saved successfully.',
      importDataBtn: 'Import data',
      importDataDesc: 'Restore settings, history, reminders, and app usage from a saved backup file.',
      importDataError: 'Could not read this backup file. Please select a valid DeskWell JSON backup.',
      uninstallSectionTitle: 'Uninstall DeskWell',
      uninstallSectionDesc: 'Removes DeskWell along with all related app data, cache, custom-drive files, and auto-start entries so nothing is left behind.',
      uninstallBtn: 'Uninstall DeskWell',
      uninstallModalTitle: 'Uninstall DeskWell & remove all data?',
      uninstallModalBody: 'Uninstalling will permanently delete all DeskWell data, cache, and leftover files from your PC. You can save a backup file first and import it in a future version.',
      uninstallWithBackupBtn: 'Keep for backup & Uninstall',
      uninstallDeleteAllBtn: 'Delete all data & Uninstall',
      uninstallErrorMsg: 'Could not start the uninstaller. Please close any background instances and try again.',
      nightGuardTitle: 'Night eye-strain guard',
      nightGuardDesc: 'Automatically shortens your eye-rest reminder interval during late-night hours.',
      nightGuardToggle: 'Enable night guard',
      nightGuardStart: 'Start time',
      nightGuardEnd: 'End time',
      nightGuardEyeInterval: 'Eye reminder every (min)',
      nightGuardActiveNow: 'Active now',
    },
    onboarding: {
      stepOf: 'Step {step} of {total}',
      welcomeTitle: 'Welcome to DeskWell',
      welcomeBadge: 'First-time setup · 100% offline',
      welcomeDesc: 'Thank you for installing DeskWell! Your calm companion for healthier posture, hydration, eye rest, and balanced screen time.',
      welcomeHighlight1: '100% offline & private — everything stays on your device.',
      welcomeHighlight2: 'Automatic active-app tracking with real desktop icons.',
      welcomeHighlight3: 'Save data & cache on any drive you prefer (D:, E:, etc.).',
      welcomeToast: 'Welcome to DeskWell! Your workspace is ready.',
      importBackupHint: 'Upgrading or returning from an earlier version?',
      importBackupBtn: 'Import backup data',
      chooseLangLabel: 'Choose your language',
      storageTitle: 'Data & cache storage',
      storageDesc: 'Prefer not to fill up your C: drive? Pick any folder or drive where DeskWell will store your history, icon cache, and app data.',
      storageCurrentLabel: 'Current storage folder',
      storageCustomBadge: 'Custom drive',
      storageDefaultBadge: 'Default folder',
      storageFreeSpace: '{size} free',
      storageChooseBtn: 'Choose folder / drive',
      storageOpenBtn: 'Open folder',
      storageResetBtn: 'Use default',
      storageRestartHint: 'Restart DeskWell to start using the new storage location.',
      storageExistingReusedHint: 'Existing DeskWell data found in this folder — nothing was overwritten. Restart DeskWell to load your saved data.',
      storageRestartBtn: 'Restart now',
      storageWebNote: 'When you install the Windows Setup (.exe), you can choose both your app install drive and your data/cache folder right here.',
      step2Title: 'Pick your reminders',
      step2Desc: 'Choose which gentle nudges you want enabled. You can tweak every interval anytime.',
      step3Title: 'Allow desktop notifications',
      step3Desc: 'Let DeskWell alert you even when this window is in the background.',
      notifWhy: 'If you decline or your browser blocks notifications, DeskWell falls back cleanly to an in-app popup so you never miss a break.',
      allowNotif: 'Enable notifications',
      notifAllowedMsg: 'Notifications enabled! You are all set.',
      notifDeniedMsg: 'Notifications blocked—no problem. In-app popups will be used instead.',
      back: 'Back',
      next: 'Continue',
      finish: 'Start using DeskWell',
      skipForNow: 'Skip for now',
    },
    common: {
      close: 'Close',
      confirm: 'Confirm',
      cancel: 'Cancel',
      enabled: 'Enabled',
      disabled: 'Disabled',
      on: 'On',
      off: 'Off',
    },
  },
  bn: {
    brandName: 'ডেস্কওয়েল',
    nav: {
      dashboard: 'ড্যাশবোর্ড',
      reminders: 'রিমাইন্ডার',
      timeline: 'টাইমলাইন',
      apps: 'অ্যাপস',
      screentime: 'স্ক্রিন টাইম',
      history: 'ইতিহাস',
      settings: 'সেটিংস',
    },
    topbar: {
      pause: 'বিরতি দিন',
      resume: 'চালু করুন',
      pausedStatus: 'ট্র্যাকিং বিরতিতে আছে',
      dndActive: 'DND চালু',
      secondaryTabNotice: 'অন্য একটি ডেস্কওয়েল ট্যাব সময় ট্র্যাক করছে যাতে হিসাব দ্বিগুণ না হয়।',
      takeControl: 'এই ট্যাবে ট্র্যাক করুন',
    },
    dashboard: {
      title: 'আজকের ডেস্ক সময়',
      subtitle: 'সরাসরি স্ক্রিন সময়, পরবর্তী রিমাইন্ডার এবং দৈনিক অভ্যাসের অগ্রগতি।',
      screenTimeToday: 'আজকের স্ক্রিন সময়',
      activeTime: 'সক্রিয় সময়',
      idleTime: 'নিষ্ক্রিয় সময়',
      breakTime: 'বিরতির সময়',
      limitWarningTitle: 'দৈনিক স্ক্রিন সময়ের সীমা অতিক্রম করেছে',
      limitWarningBody: 'আপনি আজ {hours} ঘণ্টার সক্রিয় স্ক্রিন সীমা পার করেছেন। এখন একটু লম্বা বিরতি নেওয়া বা কাজ গুছিয়ে নেওয়া ভালো।',
      nextReminders: 'পরবর্তী রিমাইন্ডার',
      noEnabledReminders: 'সব রিমাইন্ডার বন্ধ আছে। রিমাইন্ডার পেজ থেকে চালু করুন।',
      pausedLabel: 'বিরতিতে',
      outsideHours: 'কর্মঘণ্টার বাইরে',
      dndOn: 'বিরক্ত করবেন না',
      dueNow: 'এখনই সময়',
      inLabel: 'বাকি',
      progressTitle: 'আজকের অগ্রগতি',
      waterLabel: 'পানি পান',
      standLabel: 'উঠে দাঁড়ানো',
      eyeLabel: 'চোখের বিশ্রাম',
      healthScoreLabel: 'স্বাস্থ্য স্কোর',
      glassesUnit: 'গ্লাস',
      timesUnit: 'বার',
      mlUnit: 'মি.লি.',
      scoreSubtitle: 'সম্পন্ন বনাম বাদ দেওয়া রিমাইন্ডারের ভিত্তিতে',
      quickActionsTitle: 'দ্রুত কাজ',
      drankWater: 'পানি খেয়েছি',
      stoodUp: 'উঠে দাঁড়িয়েছি',
      startBreak: 'এখনই বিরতি নিন',
      tipTitle: 'এই মুহূর্তের টিপস',
      nextTip: 'অন্য টিপস',
      waterLoggedToast: 'পানি লগ হয়েছে! নিয়মিত হাইড্রেটেড থাকুন।',
      standLoggedToast: 'উঠে দাঁড়ানো লগ হয়েছে! দারুণ কাজ।',
      trackingPausedToast: 'ট্র্যাকিং থামানো হয়েছে। টাইমার বিরতিতে আছে।',
      trackingResumedToast: 'ট্র্যাকিং আবার চালু হয়েছে।',
      viewTimeline: 'টাইমলাইন দেখুন',
      manageReminders: 'রিমাইন্ডার সাজান',
      greetingMorning: 'শুভ সকাল',
      greetingAfternoon: 'শুভ দুপুর',
      greetingEvening: 'শুভ সন্ধ্যা',
      miniTimelineTitle: 'আজকের ছন্দ',
      tapGlassHint: 'লগ করতে গ্লাসে ক্লিক করুন',
      shortcutHint: 'শর্টকাট: W পানি · S দাঁড়ানো · B বিরতি · P পজ',
      dailySummaryLabel: 'আজকের লক্ষ্য',
      quickDndOn: '৩০মি ফোকাস',
      quickDndOff: 'DND বন্ধ',
      snoozedTag: 'স্নুজড',
      undo: 'ফিরিয়ে নিন',
      undoneToast: 'কাজটি ফিরিয়ে নেওয়া হয়েছে।',
      moodTitle: 'এখন কেমন লাগছে?',
      moodFresh: 'সতেজ',
      moodOkay: 'ভালো',
      moodTired: 'ক্লান্ত',
      moodTiredHint: 'চাইলে ২ মিনিটের বিরতি বা এক গ্লাস পানি খেয়ে নিন।',
      moodSavedHint: 'আজকের অনুভূতি সেভ হয়েছে।',
      eyeLoggedToast: 'চোখের বিরতি লগ হয়েছে! চোখের দারুণ যত্ন নিয়েছেন।',
      pcUptimeLabel: 'পিসি চালু',
      limitProgressLabel: 'দৈনিক সীমা',
      focusTitle: 'ফোকাস সেশন',
      focusSubtitle: 'শান্ত অফলাইন টাইমার — শেষ হলে মৃদু শব্দ বাজবে।',
      focusStart: 'ফোকাস শুরু',
      focusPause: 'বিরতি',
      focusReset: 'রিসেট',
      focusComplete: 'ফোকাস সেশন শেষ! এখন একটু ছোট বিরতি নিন।',
      focusBreakBtn: '৫ মিনিটের বিরতি নিন',
      focusMinutesShort: 'মি.',
      waterGoalHitToast: 'আজকের পানির লক্ষ্য পূরণ হয়েছে! দারুণ কাজ।',
      nightGuardActiveBadge: 'নাইট আই-গার্ড চালু আছে',
      standGoalHitToast: 'আজকের উঠে দাঁড়ানোর লক্ষ্য পূরণ হয়েছে!',
      eyeGoalHitToast: 'আজকের চোখের বিশ্রামের লক্ষ্য পূরণ হয়েছে!',
      quickEyeBreakLabel: '২০ সে. চোখের বিশ্রাম',
    },
    reminders: {
      title: 'রিমাইন্ডার',
      subtitle: 'বিরতির সময়, শব্দ, স্মার্ট নিয়ম ও নিজস্ব রিমাইন্ডার সাজিয়ে নিন।',
      addCustom: 'নতুন রিমাইন্ডার',
      builtInTitle: 'মূল রিমাইন্ডার',
      customTitle: 'নিজস্ব রিমাইন্ডার',
      noCustomYet: 'নিজের মতো রিমাইন্ডার যোগ করুন, যেমন “সঠিক ভঙ্গিতে বসা”, “কাঁধ শিথিল করা” বা “বিকালের চা”।',
      everyMinutes: 'প্রতি {m} মিনিট',
      snoozeMinutes: 'স্নুজ {m} মিনিট',
      breakSeconds: '{s} সে. বিরতি',
      dailyGoal: 'লক্ষ্য: {g}/দিন',
      glassSize: '{ml} মি.লি. / গ্লাস',
      soundLabel: 'শব্দ',
      testSound: 'শুনুন',
      edit: 'সম্পাদনা',
      delete: 'মুছুন',
      save: 'সংরক্ষণ করুন',
      cancel: 'বাতিল',
      nameLabel: 'রিমাইন্ডারের নাম',
      emojiLabel: 'ইমোজি',
      intervalLabel: 'বিরতি (মিনিট)',
      snoozeLabel: 'স্নুজ সময় (মিনিট)',
      goalLabel: 'দৈনিক লক্ষ্য',
      breakLengthLabel: 'বিরতির দৈর্ঘ্য (সেকেন্ড)',
      createTitle: 'নতুন রিমাইন্ডার তৈরি করুন',
      editTitle: 'রিমাইন্ডার সম্পাদনা',
      presetsTitle: 'দ্রুত টেমপ্লেট',
      presetPosture: 'বসার ভঙ্গি ঠিক করুন',
      presetTea: 'বিকালের চা',
      presetLunch: 'দুপুরের বিরতি',
      presetWrist: 'কবজি শিথিল করুন',
      presetWindDown: 'রাতের বিশ্রাম',
      smartRulesTitle: 'স্মার্ট নিয়ম',
      workingHoursLabel: 'কর্মঘণ্টা মেনে চলুন',
      workingHoursDesc: 'নির্ধারিত কর্মঘণ্টার বাইরে কোনো রিমাইন্ডার দেখানো হবে না।',
      startTime: 'শুরু',
      endTime: 'শেষ',
      idleResetNote: 'অটো-রিসেট চালু আছে: আপনি কোনো রিমাইন্ডারের সময়ের চেয়ে বেশি নিষ্ক্রিয় থাকলে টাইমার নিজেই রিসেট হয়ে যাবে, কারণ আপনি আগেই বিরতি নিয়েছেন।',
      dndTitle: 'বিরক্ত করবেন না (DND)',
      dndDesc: 'সাময়িকভাবে সব রিমাইন্ডার পপআপ ও শব্দ বন্ধ রাখুন।',
      dnd30m: '৩০ মিনিট',
      dnd1h: '১ ঘণ্টা',
      dndTomorrow: 'আগামীকাল পর্যন্ত',
      dndOff: 'বন্ধ করুন',
      dndUntil: 'চালু থাকবে {time} পর্যন্ত',
      stretchGuideTitle: 'সহজ ডেস্ক স্ট্রেচিং',
      recentLogTitle: 'সাম্প্রতিক রিমাইন্ডার কার্যক্রম',
      noEventsYet: 'সম্পন্ন, স্নুজ ও বাদ দেওয়া রিমাইন্ডার এখানে দেখা যাবে।',
      actionDone: 'সম্পন্ন',
      actionSnoozed: 'স্নুজড',
      actionSkipped: 'বাদ দেওয়া',
      triggerNow: 'পরীক্ষা করুন',
      deleteConfirmTitle: 'রিমাইন্ডারটি মুছে ফেলবেন?',
      deleteConfirmBody: 'এটি "{name}" মুছে ফেলবে এবং ভবিষ্যতে এর অ্যালার্ট বন্ধ করবে।',
      soundOptions: {
        chime: 'হালকা চাইম',
        bell: 'নরম ঘণ্টা',
        soft: 'মৃদু টোন',
        none: 'নিঃশব্দ',
      },
    },
    reminderModal: {
      mergedTitle: 'একটু বিরতির সময় হয়েছে',
      done: 'সম্পন্ন',
      snooze5: 'স্নুজ ৫ মি.',
      snooze10: 'স্নুজ ১০ মি.',
      skip: 'বাদ দিন',
      startGuidedBreak: 'বিরতি টাইমার শুরু',
      eyeRuleHint: '২০ ফুট (৬ মিটার) দূরের কোনো বস্তুতে ২০ সেকেন্ড তাকিয়ে থাকুন এবং ধীরে পলক ফেলুন।',
      stretchHint: 'ঘাড়, কাঁধ ও কবজির চাপ কমাতে নিচের সহজ স্ট্রেচটি অনুসরণ করুন।',
      breakTitle: 'বিরতি উপভোগ করুন',
      breakMessageEye: 'দূরের কোনো বস্তুর দিকে তাকিয়ে চোখের চাপ হালকা করুন।',
      breakMessageStretch: 'কাঁধ শিথিল করুন, কবজি ঘোরান এবং ধীরে শ্বাস নিন।',
      breakMessageDefault: 'একটু স্ক্রিন থেকে দূরে থাকুন ও বসার ভঙ্গি ঠিক করুন।',
      finishEarly: 'বিরতি শেষ করুন',
      breakComplete: 'বিরতি শেষ! আবার কাজে স্বাগতম।',
      remaining: 'বাকি',
      breatheIn: 'ধীরে শ্বাস নিন',
      breatheOut: 'আস্তে শ্বাস ছাড়ুন',
      doneConfirmTitle: 'হয়ে গেছে!',
      doneConfirmSub: 'আজকের হিসাবে সেভ হয়েছে।',
      waterHint: 'শরীর ও মন সতেজ রাখতে একটু পানি খেয়ে নিন।',
      standHint: 'একটু উঠে দাঁড়িয়ে পা-টা নাড়িয়ে নিন।',
    },
    timeline: {
      title: 'দৈনিক টাইমলাইন',
      subtitle: 'সারাদিনের সক্রিয় কাজ, নিষ্ক্রিয় সময়, বিরতি ও বন্ধ থাকার সময় দেখুন।',
      today: 'আজ',
      prevDay: 'আগের দিন',
      nextDay: 'পরের দিন',
      legendActive: 'সক্রিয়',
      legendIdle: 'নিষ্ক্রিয়',
      legendBreak: 'বিরতি',
      legendOff: 'বন্ধ',
      firstActivity: 'প্রথম কার্যক্রম',
      lastActivity: 'শেষ কার্যক্রম',
      totalActive: 'মোট সক্রিয়',
      longestStreak: 'টানা বসে থাকার সর্বোচ্চ সময়',
      limitExceeded: 'দৈনিক সীমা ({h}ঘ) অতিক্রম করেছে',
      limitStatusOk: 'দৈনিক সীমার মধ্যে ({h}ঘ)',
      noSessionsTitle: 'এই দিনের কোনো তথ্য নেই',
      noSessionsBody: 'কাজের সময় ডেস্কওয়েল খোলা রাখুন, অথবা সেটিংস থেকে ডেমো ডেটা লোড করে পুরো দিনের উদাহরণ দেখুন।',
      loadDemoPrompt: 'ডেমো ডেটা লোড করুন',
      sessionsTableTitle: 'সেশন তালিকা',
      filterAll: 'সব',
      colStart: 'শুরুর সময়',
      colEnd: 'শেষ সময়',
      colDuration: 'স্থায়িত্ব',
      colType: 'ধরন',
      typeActive: 'সক্রিয়',
      typeIdle: 'নিষ্ক্রিয়',
      typeBreak: 'বিরতি',
      tapToInspect: 'বিস্তারিত সময় দেখতে যেকোনো বারে ট্যাপ বা মাউস নিন।',
      dayHabitsTitle: 'এই দিনের অভ্যাস',
      zoomIn: 'জুম ইন',
      zoomOut: 'জুম আউট',
      resetZoom: 'রিসেট',
      zoomHint: 'টেনে সময় সিলেক্ট করুন · স্ক্রল করে জুম · প্যান করে সরান · Esc-এ ক্লিয়ার',
      jumpToSession: 'সেশনে জুম করুন',
      modeSelect: 'সিলেক্ট',
      modePan: 'প্যান',
      selectionTitle: 'সিলেক্ট করা সময়',
      selectionTotal: 'মোট নির্বাচিত সময়',
      selectionMinutes: '{m} মিনিট',
      selectionOff: 'বন্ধ / রেকর্ড নেই',
      selectionSegments: '{n}টি সেশন',
      selectionZoomBtn: 'সিলেকশনে জুম করুন',
      selectionClearBtn: 'ক্লিয়ার',
      tagPlaceholder: 'নোট লিখুন (যেমন: Client Edit, Thumbnail)…',
      saveTagBtn: 'ট্যাগ সেভ করুন',
      savedTagsTitle: 'সংরক্ষিত ট্যাগ ও নোট',
      deleteTag: 'ট্যাগ মুছুন',
      exportSelectionCsv: 'CSV',
      exportSelectionHtml: 'প্রিন্ট রিপোর্ট',
      exportLabel: 'এক্সপোর্ট',
    },
    apps: {
      title: 'অ্যাপ ব্যবহার',
      subtitle: 'কোন অ্যাপে কত সময় কাটিয়েছেন, কখন থেকে চালু হয়েছে এবং সেকেন্ডসহ মোট স্থায়িত্ব দেখুন।',
      prevDay: 'আগের দিন',
      nextDay: 'পরের দিন',
      today: 'আজ',
      liveNow: 'এখন অ্যাক্টিভ',
      trackingOn: 'ট্র্যাকিং চালু',
      trackingOff: 'ট্র্যাকিং বন্ধ',
      titlesOn: 'উইন্ডো টাইটেল চালু',
      titlesOff: 'টাইটেল লুকানো',
      desktopNoteTitle: 'অটোমেটিক অ্যাপ ট্র্যাকিং ডেস্কওয়েল ডেস্কটপ অ্যাপে কাজ করে',
      desktopNoteBody: 'প্রাইভেসির কারণে ব্রাউজার অন্য অ্যাপের তথ্য পড়তে পারে না। Windows/macOS ডেস্কটপ অ্যাপে ডেস্কওয়েল ১০০% অফলাইনে স্বয়ংক্রিয়ভাবে প্রতিটি অ্যাপের সময় হিসাব রাখে। দেখতে চাইলে নিচ থেকে ডেমো ডেটা লোড করুন বা ম্যানুয়ালি যোগ করুন।',
      totalAppTime: 'মোট অ্যাপ সময়',
      appsUsed: 'ব্যবহৃত অ্যাপ',
      topApp: 'সবচেয়ে বেশি ব্যবহৃত',
      longestSession: 'দীর্ঘতম সেশন',
      breakdownTitle: 'কোন অ্যাপে কত সময়',
      chartTitle: 'শীর্ষ অ্যাপের তুলনা',
      dayStripTitle: 'অ্যাপ পরিবর্তনের টাইমলাইন',
      sessionsTitle: 'বিস্তারিত অ্যাপ সেশন তালিকা',
      searchPlaceholder: 'অ্যাপ বা উইন্ডো টাইটেল খুঁজুন…',
      filterAllApps: 'সব অ্যাপ',
      clearFilter: 'ফিল্টার সরান',
      sortNewest: 'নতুন আগে',
      sortOldest: 'পুরোনো আগে',
      sortLongest: 'দীর্ঘতম আগে',
      colApp: 'অ্যাপ / উইন্ডো',
      colStart: 'শুরু',
      colEnd: 'শেষ',
      colDuration: 'স্থায়িত্ব',
      sessionsCount: '{n}টি সেশন',
      firstActive: 'প্রথম চালু',
      lastActive: 'সর্বশেষ',
      noDataTitle: 'এই দিনের কোনো অ্যাপ ব্যবহারের রেকর্ড নেই',
      noDataBody: 'ডেস্কওয়েল ডেস্কটপ অ্যাপ চালু রাখলে স্বয়ংক্রিয়ভাবে হিসাব জমা হবে, অথবা ডেমো ডেটা দিয়ে দেখে নিতে পারেন।',
      loadDemo: 'ডেমো ডেটা লোড করুন',
      addManual: 'অ্যাপ যোগ করুন',
      manualTitle: 'ম্যানুয়ালি অ্যাপ সেশন যোগ করুন',
      manualAppPlaceholder: 'অ্যাপের নাম (যেমন: Premiere Pro, Chrome)',
      manualWindowPlaceholder: 'উইন্ডো বা প্রজেক্টের নাম (ঐচ্ছিক)',
      manualStart: 'শুরুর সময়',
      manualEnd: 'শেষের সময়',
      manualSave: 'সেভ করুন',
      manualCancel: 'বাতিল',
      manualInvalid: 'অনুগ্রহ করে অ্যাপের নাম লিখুন এবং শুরুর চেয়ে পরের শেষ সময় দিন।',
      clearDay: 'এই দিন মুছুন',
      clearDayConfirm: 'এই দিনের সব অ্যাপ লগ মুছে ফেলবেন?',
      deleteSession: 'সেশন মুছুন',
      ofDay: 'মোট সময়ের',
      focusRatioTitle: 'ফোকাস রেশিও',
      productiveLabel: 'প্রোডাক্টিভ (ক্রিয়েটিভ ও কোডিং/AI)',
      otherLabel: 'অন্যান্য / বিনোদন',
      categoryLabel: 'ক্যাটাগরি',
      categories: {
        creative: 'ক্রিয়েটিভ',
        coding_ai: 'কোডিং ও AI',
        communication: 'যোগাযোগ',
        browser: 'ব্রাউজার',
        entertainment: 'বিনোদন',
        utility: 'ইউটিলিটি',
      },
      limitLabel: 'দৈনিক সীমা',
      noLimit: 'কোনো লিমিট নেই',
      limitMinutesUnit: 'মিনিট',
      limitExceededBadge: 'সীমা শেষ',
      limitReachedToast: '{app} আজকের নির্ধারিত সীমা ({m} মিনিট) পার করেছে।',
      limitUsedOf: '{used} / {limit}',
      limitCustomPlaceholder: 'মিনিট',
      exportReportCsv: 'CSV এক্সপোর্ট',
      exportReportHtml: 'কাজের রিপোর্ট (HTML)',
      weeklyTitle: 'গত ৭ দিনের স্ক্রিন টাইম',
      modeScreenTime: 'স্ক্রিন টাইম',
      modePcOnTime: 'পিসি চালু ছিল',
      modeAppTime: 'অ্যাপ ব্যবহার',
      weeklyTotalLabel: '৭ দিনের মোট',
      weeklyAvgLabel: 'দৈনিক গড়',
      weeklyNoAppsDay: 'এই দিনে কোনো অ্যাপের রেকর্ড পাওয়া যায়নি।',
      weeklyHourUnit: 'ঘ',
      weeklyLimitTooltip: 'দৈনিক অ্যাপ লিমিট সেট করুন',
      weeklyTodayTag: 'আজ',
      weeklyBackToToday: 'আজকে ফিরুন',
      weeklyMostUsedBadge: 'সর্বাধিক ব্যবহৃত',
      weeklySetLimitLabel: 'দৈনিক সীমা',
    },
    screenTime: {
      title: 'স্ক্রিন টাইম',
      subtitle: 'আজসহ গত ৭ দিনের পিসি চালু থাকার সময় এবং প্রতিটি দিনে কোন অ্যাপ সবচেয়ে বেশি চলেছে তা এক নজরে দেখুন।',
      emptyNotice: 'গত ৭ দিনে এখনো কোনো স্ক্রিন টাইম বা অ্যাপের রেকর্ড পাওয়া যায়নি।',
      loadDemo: 'ডেমো ডেটা লোড করুন',
    },
    history: {
      title: 'ইতিহাস ও বিশ্লেষণ',
      subtitle: 'সাপ্তাহিক ও মাসিক ধারা, স্ট্রিক, অর্জন ও ডেটা ব্যাকআপ।',
      weekly: 'সাপ্তাহিক',
      monthly: 'মাসিক',
      screenTimeChart: 'স্ক্রিন সময় (ঘণ্টা)',
      waterChart: 'পানি পান (গ্লাস)',
      standChart: 'উঠে দাঁড়ানো',
      streaksTitle: 'বর্তমান স্ট্রিক',
      waterStreak: 'পানি লক্ষ্য স্ট্রিক',
      standStreak: 'উঠে দাঁড়ানো স্ট্রিক',
      daysUnit: 'দিন',
      goalLabel: 'লক্ষ্য',
      badgesTitle: 'অর্জনসমূহ',
      insightsTitle: 'সাপ্তাহিক সারাংশ',
      insightLessSat: 'গত সপ্তাহের তুলনায় আপনি {pct}% কম বসেছেন ({thisH}ঘ বনাম {lastH}ঘ)।',
      insightMoreSat: 'গত সপ্তাহের তুলনায় আপনি {pct}% বেশি বসেছেন ({thisH}ঘ বনাম {lastH}ঘ)।',
      insightSameSat: 'আপনার স্ক্রিন সময় গত সপ্তাহের সমান ছিল ({thisH}ঘ)।',
      insightNoCompare: 'সাপ্তাহিক তুলনা দেখতে আরও এক সপ্তাহ ডেস্কওয়েল ব্যবহার করুন।',
      insightAvgSummary: 'এই সপ্তাহের দৈনিক গড়: {water} গ্লাস পানি, {stand} বার উঠে দাঁড়ানো এবং স্বাস্থ্য স্কোর {score}।',
      dataControlsTitle: 'ব্যাকআপ ও ডেটা ব্যবস্থাপনা',
      exportCsv: 'CSV এক্সপোর্ট',
      exportJson: 'JSON এক্সপোর্ট',
      importJson: 'JSON ইমপোর্ট',
      exportWeeklyCard: 'সাপ্তাহিক কার্ড (PNG)',
      weeklyCardDownloaded: 'সাপ্তাহিক সারাংশ কার্ড PNG হিসেবে সেভ হয়েছে।',
      importChoiceTitle: 'ডেস্কওয়েল ব্যাকআপ ইমপোর্ট',
      importChoiceBody: 'আপনার বর্তমান ইতিহাসের সাথে এই ব্যাকআপটি মার্জ করবেন, নাকি সব ডেটা বদলে দেবেন?',
      importMergeBtn: 'বর্তমান ডেটার সাথে মার্জ',
      importReplaceBtn: 'সব বদলে দিন',
      importMergeSuccess: 'ব্যাকআপটি আপনার বর্তমান ডেটার সাথে নিরাপদে মার্জ হয়েছে।',
      clearAll: 'সব ডেটা মুছুন',
      clearConfirmTitle: 'ডেস্কওয়েলের সব ডেটা মুছে ফেলবেন?',
      clearConfirmBody: 'এটি এই ব্রাউজার থেকে আপনার সব সেশন, রিমাইন্ডার লগ, স্ট্রিক ও ইতিহাস স্থায়ীভাবে মুছে ফেলবে।',
      importSuccess: 'ব্যাকআপ সফলভাবে ইমপোর্ট হয়েছে।',
      importError: 'ফাইলটি ইমপোর্ট করা যায়নি। একটি সঠিক ডেস্কওয়েল JSON ব্যাকআপ ফাইল দিন।',
      clearedToast: 'সব লোকাল ডেটা মুছে ফেলা হয়েছে।',
      emptyChartsTitle: 'এখনো পর্যাপ্ত ইতিহাস নেই',
      emptyChartsBody: 'ডেস্কওয়েল ব্যবহারের সাথে সাথে চার্ট পূরণ হবে, অথবা এখনই ডেমো ডেটা লোড করুন।',
      activeHours: 'সক্রিয়',
      idleHours: 'নিষ্ক্রিয়',
      glasses: 'গ্লাস',
      standUps: 'উঠে দাঁড়ানো',
      compareTitle: 'এই সপ্তাহ বনাম গত সপ্তাহ',
      compareThisWeek: 'এই সপ্তাহ',
      compareLastWeek: 'গত সপ্তাহ',
      compareActiveTime: 'অ্যাক্টিভ সময়',
      compareWater: 'পানি (গ্লাস)',
      compareStands: 'উঠে দাঁড়ানো',
      compareEyeBreaks: 'চোখের বিরতি',
      compareScore: 'গড় স্কোর',
      compareTopAppsTitle: 'অ্যাপ ব্যবহারে সবচেয়ে বড় পরিবর্তন',
      compareNoApps: 'ডেস্কটপ অ্যাপে অ্যাপ ট্র্যাক চালু রাখলে সাপ্তাহিক তুলনা দেখা যাবে।',
      badges: {
        water_streak_7: {
          title: '৭ দিনের পানি স্ট্রিক',
          desc: 'টানা ৭ দিন পানির লক্ষ্য পূরণ করুন।',
        },
        stand_streak_5: {
          title: '৫ দিনের নড়াচড়া স্ট্রিক',
          desc: 'টানা ৫ দিন উঠে দাঁড়ানোর লক্ষ্য পূরণ করুন।',
        },
        early_bird: {
          title: 'সকালের পাখি',
          desc: 'সকাল ৮টার আগে সক্রিয় সেশন শুরু করেছেন।',
        },
        eye_saver: {
          title: 'চোখের যত্নকারী',
          desc: 'মোট ২৫ বার চোখের বিরতি সম্পন্ন করেছেন।',
        },
        hydration_hero: {
          title: 'হাইড্রেশন হিরো',
          desc: 'মোট ৫০ গ্লাস পানি লগ করেছেন।',
        },
        consistent_balance: {
          title: 'নিয়মিত ভারসাম্য',
          desc: '৫টি দিনে ৮৫+ স্বাস্থ্য স্কোর অর্জন করেছেন।',
        },
      },
    },
    settings: {
      title: 'সেটিংস',
      subtitle: 'ভাষা, থিম, শব্দ, ট্র্যাকিং নিয়ম, দৈনিক লক্ষ্য ও ডেস্কটপ প্রস্তুতি।',
      appearanceTitle: 'ভাষা ও থিম',
      languageLabel: 'ভাষা',
      bengaliNumeralsLabel: 'বাংলা সংখ্যা ব্যবহার করুন',
      bengaliNumeralsDesc: 'বাংলা ভাষায় ১২৩৪ আকারে সংখ্যা দেখানো হবে।',
      themeLabel: 'থিম',
      themeLight: 'লাইট',
      themeDark: 'ডার্ক',
      themeSystem: 'সিস্টেম',
      soundTitle: 'শব্দ ও অ্যালার্ট',
      defaultSoundLabel: 'মূল রিমাইন্ডার শব্দ',
      volumeLabel: 'ভলিউম',
      muteAllLabel: 'সব শব্দ বন্ধ করুন',
      previewSound: 'শব্দ শুনুন',
      ambientSoundsLabel: 'শান্ত অ্যাম্বিয়েন্ট সাউন্ড ইফেক্ট',
      ambientSoundsDesc: 'পানি লগে হালকা পানি ঢালার শব্দ এবং চোখের বিশ্রাম শেষে নরম চাইম বাজবে।',
      previewWaterSound: 'পানির শব্দ',
      previewEyeSound: 'বিরতির চাইম',
      desktopPopupNotifNote: 'ডেস্কটপ অ্যাপ মিনিমাইজ থাকলেও যেকোনো উইন্ডোর একদম মাঝখানে রিমাইন্ডার ভেসে উঠবে।',
      notificationsTitle: 'সিস্টেম নোটিফিকেশন',
      notifGranted: 'নোটিফিকেশন চালু আছে। রিমাইন্ডারের সময় ডেস্কটপ অ্যালার্ট পাবেন।',
      notifDenied: 'ব্রাউজারে নোটিফিকেশন বন্ধ আছে। ডেস্কওয়েল অ্যাপের ভেতরে পপআপ দেখাবে।',
      notifDefault: 'উইন্ডো ব্যাকগ্রাউন্ডে থাকলেও রিমাইন্ডার পেতে নোটিফিকেশন চালু করুন।',
      notifUnsupported: 'এই ব্রাউজারে ওয়েব নোটিফিকেশন সমর্থিত নয়। অ্যাপের ভেতরে পপআপ ব্যবহার হবে।',
      enableNotif: 'নোটিফিকেশন চালু করুন',
      testNotif: 'পরীক্ষামূলক অ্যালার্ট',
      trackingTitle: 'কার্যক্রম ও স্ক্রিন সীমা',
      idleThresholdLabel: 'নিষ্ক্রিয়তার সীমা',
      idleThresholdDesc: 'এই সময় ধরে কোনো কাজ না করলে নিষ্ক্রিয় হিসেবে ধরা হবে।',
      minutesUnit: 'মিনিট',
      hoursUnit: 'ঘণ্টা',
      screenLimitToggle: 'দৈনিক স্ক্রিন সীমার সতর্কতা',
      screenLimitHoursLabel: 'দৈনিক সীমা (ঘণ্টা)',
      goalsTitle: 'দৈনিক লক্ষ্য',
      waterGoalLabel: 'পানির লক্ষ্য (গ্লাস)',
      glassSizeLabel: 'গ্লাসের মাপ (মি.লি.)',
      standGoalLabel: 'উঠে দাঁড়ানোর লক্ষ্য (বার)',
      eyeGoalLabel: 'চোখের বিরতির লক্ষ্য (বার)',
      dataTitle: 'ডেটা ও রিসেট',
      loadDemoBtn: 'ডেমো ডেটা লোড করুন',
      loadDemoDesc: 'চার্ট ও টাইমলাইন দেখতে ৩০ দিনের বাস্তবসম্মত নমুনা ডেটা যোগ করুন।',
      demoLoadedToast: '৩০ দিনের নমুনা ডেটা লোড হয়েছে।',
      resetDefaultsBtn: 'ডিফল্টে রিসেট',
      resetDefaultsDesc: 'ইতিহাস ঠিক রেখে শুধু সেটিংস ও রিমাইন্ডারের সময় ডিফল্টে ফিরিয়ে আনুন।',
      resetConfirmTitle: 'সেটিংস ডিফল্টে রিসেট করবেন?',
      resetConfirmBody: 'থিম, কর্মঘণ্টা, লক্ষ্য ও বিরতির সময় ডিফল্টে ফিরে যাবে। আপনার পুরনো ইতিহাস নিরাপদ থাকবে।',
      restartOnboarding: 'শুরুর গাইড খুলুন',
      advancedTitle: 'আরও সেটিংস',
      advancedDesc: 'আইডল টাইমার, স্ক্রিন সীমা, ডেমো ডেটা, রিসেট ও ডেস্কটপ গাইড।',
      showAdvanced: 'আরও অপশন দেখান',
      hideAdvanced: 'লুকিয়ে রাখুন',
      desktopAutoStartTitle: 'উইন্ডোজ ডেস্কটপ অ্যাপ',
      desktopAutoStartLabel: 'পিসি চালু হলেই অটো-স্টার্ট করুন',
      desktopAutoStartDesc: 'কম্পিউটার অন হলেই নিচের সিস্টেম ট্রে-তে নীরবে চালু হবে এবং সাথে সাথে স্ক্রিন-টাইম কাউন্ট শুরু করবে।',
      desktopIdleActiveNote: 'সিস্টেম-ওয়াইড আইডল ট্র্যাকিং চালু আছে (সব অ্যাপে কাজ করে)।',
      desktopGuideTitle: 'ডেস্কটপ অ্যাপ হিসেবে প্যাকেজিং (Electron / Tauri)',
      desktopGuideDesc: 'ডেস্কওয়েলের স্টোরেজ আলাদা অ্যাডাপ্টারে রাখা হয়েছে এবং সব সময় টাইমস্ট্যাম্প থেকে হিসাব হয়, তাই খুব সহজেই Electron বা Tauri দিয়ে প্যাকেজ করা যাবে।',
      desktopPoints: {
        wrapperTitle: '১. র‍্যাপার সেটআপ',
        wrapperDesc: 'Electron BrowserWindow বা Tauri webview-কে বিল্ড করা dist/ ফোল্ডারে পয়েন্ট করুন। আলাদা ব্যাকএন্ড লাগবে না।',
        uptimeTitle: '২. সিস্টেম আইডল ও আপটাইম',
        uptimeDesc: 'OS-লেভেল আইডল শনাক্ত করতে Electron powerMonitor.getSystemIdleTime() বা Tauri system idle API ব্যবহার করুন।',
        trayTitle: '৩. ট্রে আইকন ও ব্যাকগ্রাউন্ড',
        trayDesc: 'দ্রুত Pause, পানি পান ও ড্যাশবোর্ড খোলার জন্য সিস্টেম ট্রে আইকন যুক্ত করুন।',
        autostartTitle: '৪. বুটে অটো-স্টার্ট',
        autostartDesc: 'কম্পিউটার চালু হলেই ডেস্কওয়েল শুরু করতে app.setLoginItemSettings() বা tauri-plugin-autostart ব্যবহার করুন।',
      },
      backupSectionTitle: 'ব্যাকআপ ও রিস্টোর',
      backupSectionDesc: 'আনইনস্টল বা আপডেটের আগে আপনার সব ডেটা এক ফাইলে যেকোনো লোকেশনে সেভ করে রাখুন। নতুন ভার্সনে ফাইলটি ইম্পোর্ট করলেই সব আগের ডেটা ফিরে আসবে।',
      keepBackupBtn: 'ব্যাকআপ রেখে দিন',
      keepBackupSavedToast: 'ব্যাকআপ ফাইল সফলভাবে সেভ হয়েছে।',
      importDataBtn: 'ডেটা ইম্পোর্ট করুন',
      importDataDesc: 'সেভ করা ব্যাকআপ ফাইল থেকে সেটিংস, ইতিহাস, রিমাইন্ডার ও অ্যাপ ব্যবহার ফিরিয়ে আনুন।',
      importDataError: 'ব্যাকআপ ফাইলটি পড়া যায়নি। অনুগ্রহ করে সঠিক DeskWell JSON ব্যাকআপ ফাইল নির্বাচন করুন।',
      uninstallSectionTitle: 'ডেস্কওয়েল আনইনস্টল করুন',
      uninstallSectionDesc: 'অ্যাপের সাথে সম্পর্কিত সব ডেটা, ক্যাশ, কাস্টম ড্রাইভের ফাইল ও অটো-স্টার্ট এন্ট্রি মুছে ফেলবে — কোনো এক্সট্রা ফাইল পড়ে থাকবে না।',
      uninstallBtn: 'ডেস্কওয়েল আনইনস্টল করুন',
      uninstallModalTitle: 'সব ডেটা মুছে ডেস্কওয়েল আনইনস্টল করবেন?',
      uninstallModalBody: 'আনইনস্টল করলে ডেস্কওয়েলের সব ডেটা, ক্যাশ ও সম্পর্কিত ফাইল পিসি থেকে পুরোপুরি মুছে যাবে। চাইলে আগে ব্যাকআপ ফাইল সেভ করে রাখতে পারেন, যা নতুন ভার্সনে ইম্পোর্ট করতে পারবেন।',
      uninstallWithBackupBtn: 'ব্যাকআপ রেখে আনইনস্টল করুন',
      uninstallDeleteAllBtn: 'সব ডেটা মুছে আনইনস্টল করুন',
      uninstallErrorMsg: 'আনইনস্টলার চালু করা যায়নি। ব্যাকগ্রাউন্ডে কোনো ডেস্কওয়েল চালু থাকলে বন্ধ করে আবার চেষ্টা করুন।',
      nightGuardTitle: 'নাইট আই-স্ট্রেইন গার্ড',
      nightGuardDesc: 'গভীর রাতে কাজের সময় চোখের বিরতির রিমাইন্ডার স্বয়ংক্রিয়ভাবে ঘন করে দেয়।',
      nightGuardToggle: 'নাইট গার্ড চালু করুন',
      nightGuardStart: 'শুরুর সময়',
      nightGuardEnd: 'শেষের সময়',
      nightGuardEyeInterval: 'চোখের বিরতি প্রতি (মিনিট)',
      nightGuardActiveNow: 'এখন সক্রিয়',
    },
    onboarding: {
      stepOf: 'ধাপ {step} / {total}',
      welcomeTitle: 'ডেস্কওয়েলে স্বাগতম!',
      welcomeBadge: 'প্রথমবার সেটআপ · ১০০% অফলাইন',
      welcomeDesc: 'ডেস্কওয়েল ইনস্টল করার জন্য ধন্যবাদ! সুস্থ ভঙ্গি, নিয়মিত পানি পান, চোখের বিশ্রাম ও ভারসাম্যপূর্ণ স্ক্রিন সময়ের শান্ত সঙ্গী।',
      welcomeHighlight1: '১০০% অফলাইন ও প্রাইভেট — সব ডেটা আপনার ডিভাইসেই থাকে।',
      welcomeHighlight2: 'অটোমেটিক অ্যাপ ট্র্যাকিং ও ডেস্কটপের আসল আইকন।',
      welcomeHighlight3: 'C: ড্রাইভ বাদে যেকোনো ড্রাইভে (D:, E:) ডেটা ও ক্যাশ রাখার সুবিধা।',
      welcomeToast: 'ডেস্কওয়েলে স্বাগতম! সবকিছু প্রস্তুত।',
      importBackupHint: 'আগের ভার্সনের ব্যাকআপ ফাইল আছে?',
      importBackupBtn: 'আগের ডেটা ইম্পোর্ট করুন',
      chooseLangLabel: 'আপনার ভাষা বেছে নিন',
      storageTitle: 'ডেটা ও ক্যাশ স্টোরেজ ফোল্ডার',
      storageDesc: 'C: ড্রাইভ ভরে না ফেলে অন্য ড্রাইভে রাখতে চান? ডেস্কওয়েলের সব ডেটা, আইকন ক্যাশ ও হিস্ট্রি কোথায় জমা হবে তা এখান থেকে বেছে নিন।',
      storageCurrentLabel: 'বর্তমান স্টোরেজ ফোল্ডার',
      storageCustomBadge: 'কাস্টম ড্রাইভ',
      storageDefaultBadge: 'ডিফল্ট ফোল্ডার',
      storageFreeSpace: '{size} ফাঁকা',
      storageChooseBtn: 'ফোল্ডার / ড্রাইভ বেছে নিন',
      storageOpenBtn: 'ফোল্ডার খুলুন',
      storageResetBtn: 'ডিফল্টে ফিরুন',
      storageRestartHint: 'নতুন ফোল্ডারে ডেটা ও ক্যাশ চালু করতে ডেস্কওয়েল রিস্টার্ট করুন।',
      storageExistingReusedHint: 'এই ফোল্ডারে আগে থেকেই ডেস্কওয়েলের ডেটা পাওয়া গেছে — কোনো কিছু ওভাররাইট করা হয়নি। রিস্টার্ট করলে আপনার পুরনো ডেটাই লোড হবে।',
      storageRestartBtn: 'এখনই রিস্টার্ট করুন',
      storageWebNote: 'Windows Setup (.exe) ইনস্টলার দিয়ে ইনস্টল করার সময় অ্যাপ ইনস্টল ড্রাইভের পাশাপাশি এখানে ডেটা ও ক্যাশ রাখার ফোল্ডারও বেছে নেওয়া যাবে।',
      step2Title: 'রিমাইন্ডার বেছে নিন',
      step2Desc: 'কোন রিমাইন্ডারগুলো চালু রাখতে চান তা নির্বাচন করুন। পরে যেকোনো সময় পরিবর্তন করা যাবে।',
      step3Title: 'নোটিফিকেশন অনুমতি দিন',
      step3Desc: 'উইন্ডো ব্যাকগ্রাউন্ডে থাকলেও সময়মতো বিরতির বার্তা পেতে অনুমতি দিন।',
      notifWhy: 'আপনি অনুমতি না দিলে বা ব্রাউজার ব্লক করলে ডেস্কওয়েল অ্যাপের ভেতরেই সুন্দর পপআপ দেখাবে।',
      allowNotif: 'নোটিফিকেশন চালু করুন',
      notifAllowedMsg: 'নোটিফিকেশন চালু হয়েছে! আপনি প্রস্তুত।',
      notifDeniedMsg: 'নোটিফিকেশন ব্লক করা হয়েছে—সমস্যা নেই, অ্যাপের ভেতরে পপআপ দেখানো হবে।',
      back: 'পিছনে',
      next: 'পরবর্তী',
      finish: 'ডেস্কওয়েল শুরু করুন',
      skipForNow: 'এখন বাদ দিন',
    },
    common: {
      close: 'বন্ধ করুন',
      confirm: 'নিশ্চিত করুন',
      cancel: 'বাতিল',
      enabled: 'চালু',
      disabled: 'বন্ধ',
      on: 'চালু',
      off: 'বন্ধ',
    },
  },
};

export function interpolate(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}
