import initial from './001-initial.js';
import messages from './002-messages.js';
import activityVersion from './003-activity-version.js';
import newsNotifications from './004-news-notifications.js';
import roomBans from './005-room-bans.js';
import messageImages from './006-message-images.js';
import directMessages from './007-direct-messages.js';
import storedImages from './008-stored-images.js';
import childLastName from './009-child-last-name.js';
import activityPlans from './010-activity-plans.js';
import infirmary from './011-infirmary.js';
import childFiles from './012-child-files.js';
import appliedDatasets from './013-applied-datasets.js';

export const migrations: readonly { name: string; sql: string }[] = [
  { name: '001-initial', sql: initial },
  { name: '002-messages', sql: messages },
  { name: '003-activity-version', sql: activityVersion },
  { name: '004-news-notifications', sql: newsNotifications },
  { name: '005-room-bans', sql: roomBans },
  { name: '006-message-images', sql: messageImages },
  { name: '007-direct-messages', sql: directMessages },
  { name: '008-stored-images', sql: storedImages },
  { name: '009-child-last-name', sql: childLastName },
  { name: '010-activity-plans', sql: activityPlans },
  { name: '011-infirmary', sql: infirmary },
  { name: '012-child-files', sql: childFiles },
  { name: '013-applied-datasets', sql: appliedDatasets },
];
