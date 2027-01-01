import { randomUUID } from 'node:crypto';
import { AnnouncePlanChange } from './application/use-cases/announce-plan-change.js';
import { AddFollowUp } from './application/use-cases/add-follow-up.js';
import { Authenticate } from './application/use-cases/authenticate.js';
import { EnrollChild } from './application/use-cases/enroll-child.js';
import { GetActivity } from './application/use-cases/get-activity.js';
import { GetDashboard } from './application/use-cases/get-dashboard.js';
import { GetHealth } from './application/use-cases/get-health.js';
import { GetNotifications } from './application/use-cases/get-notifications.js';
import { KickFromRoom } from './application/use-cases/kick-from-room.js';
import { JoinRoom } from './application/use-cases/join-room.js';
import { LeaveRoom } from './application/use-cases/leave-room.js';
import { ListActivities } from './application/use-cases/list-activities.js';
import {
  AddChildDocument,
  ReadChildDocument,
  RemoveChildDocument,
} from './application/use-cases/child-documents.js';
import { GetChildFile } from './application/use-cases/get-child-file.js';
import { ListCandidates } from './application/use-cases/list-candidates.js';
import { ListChildFiles } from './application/use-cases/list-child-files.js';
import { SaveChild } from './application/use-cases/save-child.js';
import { ListChildren } from './application/use-cases/list-children.js';
import { ListNews } from './application/use-cases/list-news.js';
import { Login } from './application/use-cases/login.js';
import { MarkNotificationsRead } from './application/use-cases/mark-notifications-read.js';
import { PublishNews } from './application/use-cases/publish-news.js';
import { ReportRoomActivity } from './application/use-cases/report-room-activity.js';
import { GetInfirmary } from './application/use-cases/get-infirmary.js';
import { RecordCare } from './application/use-cases/record-care.js';
import { UpdateInfirmaryInfo } from './application/use-cases/update-infirmary-info.js';
import { GetMessageImage } from './application/use-cases/get-message-image.js';
import { GetConversation } from './application/use-cases/get-conversation.js';
import { ListContacts } from './application/use-cases/list-contacts.js';
import { MarkConversationRead } from './application/use-cases/mark-conversation-read.js';
import { SendDirectMessage } from './application/use-cases/send-direct-message.js';
import { SendImage } from './application/use-cases/send-image.js';
import { SendMessage } from './application/use-cases/send-message.js';
import { TrackConnection } from './application/use-cases/track-connection.js';
import { EditPlan } from './application/use-cases/edit-plan.js';
import { GetTeamPlans } from './application/use-cases/get-team-plans.js';
import { GetMyPlan } from './application/use-cases/get-my-plan.js';
import { GetSharedPlanning } from './application/use-cases/get-shared-planning.js';
import { ListPlansToReview } from './application/use-cases/list-plans-to-review.js';
import { ReviewPlan } from './application/use-cases/review-plan.js';
import { SaveMyPlan } from './application/use-cases/save-my-plan.js';
import { SubmitMyPlan } from './application/use-cases/submit-my-plan.js';
import { WithdrawMyPlan } from './application/use-cases/withdraw-my-plan.js';
import { UnbanFromRoom } from './application/use-cases/unban-from-room.js';
import { UnenrollChild } from './application/use-cases/unenroll-child.js';
import { loadEnv } from './config/env.js';
import { loadDemoData } from './infrastructure/demo/load-demo.js';
import { isDatabaseEmpty, loadFixtures } from './infrastructure/fixtures/load-fixtures.js';
import { migrate } from './infrastructure/postgres/migrate.js';
import { PgActivityPlanRepository } from './infrastructure/postgres/pg-activity-plan-repository.js';
import { PgActivityRepository } from './infrastructure/postgres/pg-activity-repository.js';
import { PgChildFileRepository } from './infrastructure/postgres/pg-child-file-repository.js';
import { PgChildRepository } from './infrastructure/postgres/pg-child-repository.js';
import { PgFollowerRepository } from './infrastructure/postgres/pg-follower-repository.js';
import { PgMessageRepository } from './infrastructure/postgres/pg-message-repository.js';
import { PgNewsRepository } from './infrastructure/postgres/pg-news-repository.js';
import { PgNotificationRepository } from './infrastructure/postgres/pg-notification-repository.js';
import { PgDirectMessageRepository } from './infrastructure/postgres/pg-direct-message-repository.js';
import { PgInfirmaryRepository } from './infrastructure/postgres/pg-infirmary-repository.js';
import { PgRoomBanRepository } from './infrastructure/postgres/pg-room-ban-repository.js';
import { PgUserRepository } from './infrastructure/postgres/pg-user-repository.js';
import { createPgPool } from './infrastructure/postgres/pool.js';
import { PostgresHealthProbe } from './infrastructure/postgres/postgres-health-probe.js';
import { createImageStorage } from './infrastructure/storage/create-image-storage.js';
import { createRedis } from './infrastructure/redis/client.js';
import { RedisEventBus } from './infrastructure/redis/redis-event-bus.js';
import { RedisHealthProbe } from './infrastructure/redis/redis-health-probe.js';
import { RedisPresenceStore, clearPresence } from './infrastructure/redis/redis-presence-store.js';
import { JoseTokenService } from './infrastructure/security/jose-token-service.js';
import { ScryptPasswordHasher } from './infrastructure/security/scrypt-password-hasher.js';
import { buildHttpServer } from './interface/http/server.js';
import { forwardEventsToSse } from './interface/sse/register-sse.js';
import { SseHub } from './interface/sse/sse-hub.js';
import { registerHandlers } from './interface/ws/register-handlers.js';
import { createSocketServer } from './interface/ws/socket-server.js';

async function main(): Promise<void> {
  const env = loadEnv();
  const onError = (error: unknown) => app.log.error(error);
  const clock = () => new Date();

  const pool = createPgPool(env.DATABASE_URL);
  const applied = await migrate(pool);
  const redis = createRedis(env.REDIS_URL);
  await redis.connect();
  await clearPresence(redis);
  const bus = await RedisEventBus.connect(redis, (error) => onError(error));

  const users = new PgUserRepository(pool);
  const activities = new PgActivityRepository(pool);
  const children = new PgChildRepository(pool);
  const childFiles = new PgChildFileRepository(pool);
  const messages = new PgMessageRepository(pool);
  const images = await createImageStorage(env, pool);
  const news = new PgNewsRepository(pool);
  const notifications = new PgNotificationRepository(pool);
  const followers = new PgFollowerRepository(pool);
  const bans = new PgRoomBanRepository(pool);
  const directMessages = new PgDirectMessageRepository(pool);
  const plans = new PgActivityPlanRepository(pool);
  const infirmary = new PgInfirmaryRepository(pool);
  const presence = new RedisPresenceStore(redis);
  const tokens = new JoseTokenService(env.JWT_SECRET, env.SESSION_TTL_SECONDS);
  const hasher = new ScryptPasswordHasher();

  const seeded = env.SEED_ON_START && (await isDatabaseEmpty(pool));
  if (seeded) await loadFixtures(pool, hasher);

  const authenticate = new Authenticate(tokens, users);
  const listNews = new ListNews(news);
  const getDashboard = new GetDashboard(activities, presence, messages, users, clock);
  const reportRoomActivity = new ReportRoomActivity(
    activities,
    children,
    followers,
    presence,
    notifications,
    bus,
    randomUUID,
    clock,
  );
  const announcePlanChange = new AnnouncePlanChange(notifications, bus, randomUUID, clock);
  const hub = new SseHub();

  const app = buildHttpServer({
    logLevel: env.LOG_LEVEL,
    cookieSecure: env.COOKIE_SECURE,
    sessionTtlSeconds: env.SESSION_TTL_SECONDS,
    getHealth: new GetHealth([new PostgresHealthProbe(pool), new RedisHealthProbe(redis)], () =>
      process.uptime(),
    ),
    login: new Login(users, hasher, tokens),
    authenticate,
    listActivities: new ListActivities(activities),
    getActivity: new GetActivity(activities),
    listCandidates: new ListCandidates(activities, children),
    listChildren: new ListChildren(children),
    listChildFiles: new ListChildFiles(childFiles, activities, clock),
    getChildFile: new GetChildFile(childFiles, activities, clock),
    saveChild: new SaveChild(childFiles, randomUUID, clock),
    addChildDocument: new AddChildDocument(childFiles, randomUUID, clock),
    readChildDocument: new ReadChildDocument(childFiles),
    removeChildDocument: new RemoveChildDocument(childFiles),
    getMessageImage: new GetMessageImage(messages, images, bans),
    listNews,
    publishNews: new PublishNews(news, users, notifications, bus, randomUUID, clock),
    getNotifications: new GetNotifications(notifications),
    markNotificationsRead: new MarkNotificationsRead(notifications, bus, clock),
    getMyPlan: new GetMyPlan(plans),
    saveMyPlan: new SaveMyPlan(plans, randomUUID),
    submitMyPlan: new SubmitMyPlan(plans, users, announcePlanChange, clock),
    withdrawMyPlan: new WithdrawMyPlan(plans, announcePlanChange),
    listPlansToReview: new ListPlansToReview(plans, users),
    reviewPlan: new ReviewPlan(plans, announcePlanChange, clock),
    getTeamPlans: new GetTeamPlans(plans, users),
    editPlan: new EditPlan(plans, announcePlanChange, randomUUID),
    getSharedPlanning: new GetSharedPlanning(plans, activities, users),
    getInfirmary: new GetInfirmary(infirmary, users, clock),
    recordCare: new RecordCare(infirmary, children, users, notifications, bus, randomUUID, clock),
    addFollowUp: new AddFollowUp(infirmary, bus, randomUUID, clock),
    updateInfirmaryInfo: new UpdateInfirmaryInfo(infirmary, bus),
    getDashboard,
    trackConnection: new TrackConnection(presence, bus),
    hub,
    onError,
  });
  if (applied.length > 0) app.log.info({ applied }, 'migrations appliquées');
  if (seeded) app.log.info('base vide : fixtures chargées');
  if (env.DEMO_DATA) {
    const added = await loadDemoData(pool, hasher, clock()).catch((error: unknown) => {
      app.log.error(error, 'données de démo non chargées, base inchangée');
      return false;
    });
    if (added) app.log.info('données de démo ajoutées');
  }

  const stopForwarding = forwardEventsToSse(bus, hub, getDashboard, onError);

  const io = createSocketServer(app, authenticate, redis);
  registerHandlers(io, {
    joinRoom: new JoinRoom(activities, messages, presence, users, followers, bans),
    leaveRoom: new LeaveRoom(presence, users),
    sendMessage: new SendMessage(messages, presence, randomUUID, clock),
    sendImage: new SendImage(messages, images, presence, randomUUID, clock),
    enrollChild: new EnrollChild(activities, children, presence, clock),
    unenrollChild: new UnenrollChild(activities, presence),
    reportRoomActivity,
    kickFromRoom: new KickFromRoom(
      activities,
      users,
      bans,
      followers,
      presence,
      notifications,
      bus,
      randomUUID,
      clock,
    ),
    unbanFromRoom: new UnbanFromRoom(bans, users),
    listContacts: new ListContacts(users, directMessages),
    getConversation: new GetConversation(users, directMessages),
    sendDirectMessage: new SendDirectMessage(users, directMessages, randomUUID, clock),
    markConversationRead: new MarkConversationRead(directMessages, clock),
    onError,
  });

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, 'arrêt en cours');
    stopForwarding();
    io.disconnectSockets(true);
    await app.close();
    await Promise.allSettled([bus.close(), pool.end(), redis.quit()]);
    process.exit(0);
  };
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));

  await app.listen({ host: '0.0.0.0', port: env.API_PORT });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
