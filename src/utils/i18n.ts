import type { Language } from '../types';

export interface Translations {
  brandName: string;
  nav: {
    dashboard: string;
    reminders: string;
    timeline: string;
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
  };
  onboarding: {
    stepOf: string;
    welcomeTitle: string;
    welcomeDesc: string;
    chooseLangLabel: string;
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
    },
    onboarding: {
      stepOf: 'Step {step} of {total}',
      welcomeTitle: 'Welcome to DeskWell',
      welcomeDesc: 'Your calm companion for healthier posture, hydration, eye rest, and balanced screen time.',
      chooseLangLabel: 'Choose your language',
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
    },
    onboarding: {
      stepOf: 'ধাপ {step} / {total}',
      welcomeTitle: 'ডেস্কওয়েলে স্বাগতম',
      welcomeDesc: 'সুস্থ ভঙ্গি, নিয়মিত পানি পান, চোখের বিশ্রাম ও ভারসাম্যপূর্ণ স্ক্রিন সময়ের শান্ত সঙ্গী।',
      chooseLangLabel: 'আপনার ভাষা বেছে নিন',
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
