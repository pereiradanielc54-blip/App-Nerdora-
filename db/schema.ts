import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  displayName: text("display_name"),
  firstSeenAt: text("first_seen_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  lastSeenAt: text("last_seen_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const activityEvents = sqliteTable(
  "activity_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    visitorId: text("visitor_id").notNull(),
    userId: text("user_id"),
    eventType: text("event_type").notNull(),
    animeId: integer("anime_id"),
    animeTitle: text("anime_title"),
    searchTerm: text("search_term"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_activity_events_type").on(table.eventType),
    index("idx_activity_events_anime_title").on(table.animeTitle),
  ],
);

export const translationCache = sqliteTable("translation_cache", {
  sourceHash: text("source_hash").primaryKey(),
  sourceText: text("source_text").notNull(),
  translatedText: text("translated_text").notNull(),
  sourceLanguage: text("source_language").notNull().default("en"),
  targetLanguage: text("target_language").notNull().default("pt-BR"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const streamingLinkSubmissions = sqliteTable(
  "streaming_link_submissions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    animeKey: text("anime_key").notNull(),
    animeTitle: text("anime_title").notNull(),
    platform: text("platform").notNull(),
    url: text("url").notNull(),
    status: text("status").notNull().default("pending"),
    submittedBy: text("submitted_by"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    reviewedAt: text("reviewed_at"),
  },
  (table) => [
    index("idx_streaming_links_anime_status").on(table.animeKey, table.status),
    index("idx_streaming_links_status_created").on(
      table.status,
      table.createdAt,
    ),
  ],
);

export const userLists = sqliteTable("user_lists", {
  userId: text("user_id").primaryKey(),
  planned: text("planned").notNull().default("[]"),
  watching: text("watching").notNull().default("[]"),
  completed: text("completed").notNull().default("[]"),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const userProfiles = sqliteTable("user_profiles", {
  userId: text("user_id").primaryKey(),
  username: text("username").unique(),
  publicName: text("public_name"),
  listsPublic: integer("lists_public", { mode: "boolean" }).notNull().default(false),
  bio: text("bio").notNull().default(""),
  photoKey: text("photo_key"),
  googlePhotoUrl: text("google_photo_url"),
  coverKey: text("cover_key"),
  achievements: text("achievements").notNull().default("[]"),
  featuredAchievement: text("featured_achievement"),
  ownedFrames: text("owned_frames").notNull().default('["inicio","sakura","oceano","folha","brasa"]'),
  equippedFrame: text("equipped_frame").notNull().default("inicio"),
  equippedTheme: text("equipped_theme").notNull().default("inicio-theme"),
  coins: integer("coins").notNull().default(0),
  claimedMissions: text("claimed_missions").notNull().default("[]"),
  birthDate: text("birth_date"),
  gender: text("gender"),
  pronouns: text("pronouns"),
  stateIbgeId: integer("state_ibge_id"),
  stateUf: text("state_uf"),
  stateName: text("state_name"),
  cityIbgeId: integer("city_ibge_id"),
  cityName: text("city_name"),
  showAge: integer("show_age").notNull().default(0),
  showCity: integer("show_city").notNull().default(0),
  nearbyEnabled: integer("nearby_enabled").notNull().default(0),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("idx_user_profiles_nearby_city").on(table.nearbyEnabled, table.cityIbgeId),
  index("idx_user_profiles_nearby_state").on(table.nearbyEnabled, table.stateIbgeId),
]);

export const socialPosts = sqliteTable(
  "social_posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    authorId: text("author_id").notNull(),
    kind: text("kind").notNull().default("post"),
    content: text("content").notNull(),
    animeId: text("anime_id"),
    animeTitle: text("anime_title"),
    animeCover: text("anime_cover"),
    mediaKey: text("media_key"),
    mediaType: text("media_type"),
    visibility: text("visibility").notNull().default("public"),
    animeSource: text("anime_source").notNull().default("anilist"),
    postType: text("post_type").notNull().default("text"),
    pollOptions: text("poll_options").notNull().default("[]"),
    reviewRating: integer("review_rating"),
    mediaItemKey: text("media_item_key"),
    pinned: integer("pinned").notNull().default(0),
    hidden: integer("hidden").notNull().default(0),
    spoiler: integer("spoiler").notNull().default(0),
    expiresAt: text("expires_at"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_social_posts_created").on(table.createdAt),
    index("idx_social_posts_author_created").on(table.authorId, table.createdAt),
    index("idx_social_posts_kind_expires").on(table.kind, table.expiresAt),
  ],
);

export const postAnime = sqliteTable("post_anime", {
  postId: integer("post_id").notNull(),
  mediaItemKey: text("media_item_key").notNull(),
  animeSource: text("anime_source").notNull(),
  animeId: text("anime_id").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("post_anime_pair").on(table.postId, table.mediaItemKey),
  index("idx_post_anime_work_post").on(table.animeSource, table.animeId, table.postId),
  index("idx_post_anime_post").on(table.postId),
]);

export const notifications = sqliteTable(
  "notifications",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull(),
    actorId: text("actor_id"),
    type: text("type").notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    referenceId: text("reference_id"),
    readAt: text("read_at"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_notifications_user_read_created").on(table.userId, table.readAt, table.createdAt),
  ],
);

export const friendships = sqliteTable(
  "friendships",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    requesterId: text("requester_id").notNull(),
    addresseeId: text("addressee_id").notNull(),
    status: text("status").notNull().default("pending"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("idx_friendships_pair").on(table.requesterId, table.addresseeId),
    index("idx_friendships_addressee_status").on(table.addresseeId, table.status),
    index("idx_friendships_requester_status").on(table.requesterId, table.status),
  ],
);

export const follows = sqliteTable("follows", {
  followerId: text("follower_id").notNull(), followingId: text("following_id").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, t => [uniqueIndex("follows_pair").on(t.followerId,t.followingId), index("follows_target").on(t.followingId)]);
export const blocks = sqliteTable("blocks", {
  userId:text("user_id").notNull(), targetId:text("target_id").notNull(),
}, t => [uniqueIndex("blocks_pair").on(t.userId,t.targetId), index("blocks_target").on(t.targetId)]);
export const socialSettings = sqliteTable("social_settings", {
  userId:text("user_id").primaryKey(), listsVisibility:text("lists_visibility").notNull().default("legacy"),
  messagesVisibility:text("messages_visibility").notNull().default("friends"),
  notificationsEnabled:integer("notifications_enabled").notNull().default(1),
  pushEnabled:integer("push_enabled").notNull().default(0),
  pushMessagePreview:integer("push_message_preview").notNull().default(1),
  notifyMessages:integer("notify_messages").notNull().default(1),
  notifyFollowers:integer("notify_followers").notNull().default(1),
  notifyFriends:integer("notify_friends").notNull().default(1),
  notifyLikes:integer("notify_likes").notNull().default(1),
  notifyComments:integer("notify_comments").notNull().default(1),
  notifyMentions:integer("notify_mentions").notNull().default(1),
  notifyRecommendations:integer("notify_recommendations").notNull().default(1),
  notifyNews:integer("notify_news").notNull().default(1),
  reduceMotion:integer("reduce_motion").notNull().default(0),
  migrated:integer("migrated").notNull().default(0), suspended:integer("suspended").notNull().default(0),
});
export const postReactions = sqliteTable("post_reactions", {
  postId:integer("post_id").notNull(), userId:text("user_id").notNull(), kind:text("kind").notNull(),
  createdAt:text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
},t=>[uniqueIndex("reactions_pair").on(t.postId,t.userId,t.kind),index("reactions_user").on(t.userId,t.kind)]);
export const comments = sqliteTable("comments", {
  id:integer("id").primaryKey({autoIncrement:true}), postId:integer("post_id").notNull(),
  userId:text("user_id").notNull(), content:text("content").notNull(), parentId:integer("parent_id"),
  createdAt:text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
},t=>[index("comments_post").on(t.postId,t.createdAt)]);
export const reports = sqliteTable("reports", {
  id:integer("id").primaryKey({autoIncrement:true}), userId:text("user_id").notNull(),
  targetType:text("target_type").notNull(), targetId:text("target_id").notNull(), reason:text("reason").notNull(),
  status:text("status").notNull().default("pending"), createdAt:text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
},t=>[index("reports_status").on(t.status,t.createdAt)]);
export const adminAudit = sqliteTable("admin_audit", {
  id:integer("id").primaryKey({autoIncrement:true}), actorId:text("actor_id").notNull(),
  action:text("action").notNull(), targetId:text("target_id").notNull(), reason:text("reason").notNull(),
  createdAt:text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
export const coinLedger = sqliteTable("coin_ledger", {
  id:integer("id").primaryKey({autoIncrement:true}), userId:text("user_id").notNull(),
  delta:integer("delta").notNull(), reason:text("reason").notNull(), actorId:text("actor_id").notNull(),
  createdAt:text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
},t=>[index("ledger_user").on(t.userId,t.createdAt)]);
export const directMessages = sqliteTable("direct_messages", {
  id:integer("id").primaryKey({autoIncrement:true}), senderId:text("sender_id").notNull(),
  recipientId:text("recipient_id").notNull(), content:text("content").notNull(), readAt:text("read_at"),
  deliveredAt:text("delivered_at"), spoiler:integer("spoiler").notNull().default(0),
  animeSource:text("anime_source"), animeId:text("anime_id"), animeTitle:text("anime_title"), animeCover:text("anime_cover"),
  mediaKey:text("media_key"), mediaType:text("media_type"),
  createdAt:text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
},t=>[index("messages_recipient").on(t.recipientId,t.createdAt),index("messages_sender").on(t.senderId,t.createdAt)]);
export const notificationDevices=sqliteTable("notification_devices",{
  id:integer("id").primaryKey({autoIncrement:true}),userId:text("user_id").notNull(),deviceId:text("device_id").notNull(),
  endpoint:text("endpoint").notNull(),p256dh:text("p256dh").notNull(),auth:text("auth").notNull(),platform:text("platform").notNull().default("web"),
  enabled:integer("enabled").notNull().default(1),lastSeen:text("last_seen").notNull().default(sql`CURRENT_TIMESTAMP`),createdAt:text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
},t=>[uniqueIndex("notification_device_endpoint").on(t.endpoint),uniqueIndex("notification_device_user_device").on(t.userId,t.deviceId),index("notification_devices_user_enabled").on(t.userId,t.enabled)]);
export const conversationSettings=sqliteTable("conversation_settings",{
  userId:text("user_id").notNull(),peerId:text("peer_id").notNull(),mutedUntil:text("muted_until"),notificationsEnabled:integer("notifications_enabled").notNull().default(1),
  updatedAt:text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
},t=>[uniqueIndex("conversation_settings_pair").on(t.userId,t.peerId)]);
export const libraryDetails = sqliteTable("library_details", {
  userId:text("user_id").notNull(), title:text("title").notNull(), favorite:integer("favorite").notNull().default(0),
  abandoned:integer("abandoned").notNull().default(0), episodes:integer("episodes").notNull().default(0),
  rating:integer("rating"), startedAt:text("started_at"), completedAt:text("completed_at"), note:text("note").notNull().default(""),
},t=>[uniqueIndex("library_details_pair").on(t.userId,t.title)]);
export const rateLimits = sqliteTable("rate_limits", {
  key:text("key").primaryKey(), count:integer("count").notNull(), bucket:integer("bucket").notNull(),
});

export const mediaItems=sqliteTable("media_items",{key:text("key").primaryKey(),type:text("type").notNull().default("anime"),provider:text("provider").notNull(),externalId:text("external_id").notNull(),title:text("title").notNull(),cover:text("cover")},t=>[uniqueIndex("media_provider_identity").on(t.type,t.provider,t.externalId)]);
export const pollVotes=sqliteTable("poll_votes",{postId:integer("post_id").notNull(),userId:text("user_id").notNull(),option:integer("option").notNull()},t=>[uniqueIndex("poll_user").on(t.postId,t.userId)]);
export const adminRoles=sqliteTable("admin_roles",{userId:text("user_id").primaryKey(),role:text("role").notNull()});
export const animeClassification=sqliteTable("anime_classification",{title:text("title").primaryKey(),isekai:integer("isekai").notNull(),providerId:text("provider_id").notNull()});
export const catalogEntries=sqliteTable("catalog_entries",{key:text("key").primaryKey(),data:text("data").notNull(),aliases:text("aliases").notNull().default("[]"),status:text("status").notNull().default("draft"),version:integer("version").notNull().default(1),updatedBy:text("updated_by").notNull(),updatedAt:text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`)},t=>[index("catalog_status").on(t.status,t.updatedAt)]);
export const catalogRevisions=sqliteTable("catalog_revisions",{id:integer("id").primaryKey({autoIncrement:true}),key:text("key").notNull(),version:integer("version").notNull(),snapshot:text("snapshot").notNull(),actorId:text("actor_id").notNull(),reason:text("reason").notNull(),createdAt:text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`)},t=>[uniqueIndex("catalog_revision_version").on(t.key,t.version)]);
export const blockedStreamingLinks=sqliteTable("blocked_streaming_links",{animeKey:text("anime_key").notNull(),url:text("url").notNull()},t=>[uniqueIndex("blocked_streaming_pair").on(t.animeKey,t.url)]);


export const nerdoraSyncSettings = sqliteTable("nerdora_sync_settings", {
  userId: text("user_id").primaryKey(),
  enabled: integer("enabled").notNull().default(0),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const nerdoraSyncProgress = sqliteTable("nerdora_sync_progress", {
  userId: text("user_id").notNull(),
  animeTitle: text("anime_title").notNull(),
  provider: text("provider").notNull().default(""),
  mediaId: text("media_id").notNull().default(""),
  episode: integer("episode").notNull().default(0),
  totalEpisodes: integer("total_episodes").notNull().default(0),
  progressPercent: integer("progress_percent").notNull().default(0),
  status: text("status").notNull().default("started"),
  source: text("source").notNull().default("nerdora-sync"),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, t => [
  uniqueIndex("nerdora_sync_progress_pair").on(t.userId, t.animeTitle),
  index("idx_nerdora_sync_progress_user_updated").on(t.userId, t.updatedAt),
]);


export const gameSaves=sqliteTable("game_saves",{
  userId:text("user_id").notNull(),
  gameKey:text("game_key").notNull(),
  revision:integer("revision").notNull().default(1),
  saveJson:text("save_json").notNull(),
  summaryJson:text("summary_json").notNull().default("{}"),
  updatedAt:text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
},t=>[
  uniqueIndex("game_saves_user_game").on(t.userId,t.gameKey),
  index("game_saves_game_updated").on(t.gameKey,t.updatedAt),
]);

export const gameArenaProfiles=sqliteTable("game_arena_profiles",{
  userId:text("user_id").primaryKey(),
  seasonId:text("season_id").notNull(),
  rating:integer("rating").notNull().default(1200),
  wins:integer("wins").notNull().default(0),
  losses:integer("losses").notNull().default(0),
  defenseWins:integer("defense_wins").notNull().default(0),
  defenseLosses:integer("defense_losses").notNull().default(0),
  defenseJson:text("defense_json"),
  defensePower:integer("defense_power").notNull().default(0),
  dailyKey:text("daily_key").notNull().default(""),
  dailyAttacks:integer("daily_attacks").notNull().default(0),
  updatedAt:text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
},t=>[
  index("game_arena_profiles_season_rating").on(t.seasonId,t.rating),
]);

export const gameArenaBattles=sqliteTable("game_arena_battles",{
  id:text("id").primaryKey(),
  seasonId:text("season_id").notNull(),
  token:text("token").notNull().unique(),
  attackerId:text("attacker_id").notNull(),
  defenderId:text("defender_id").notNull(),
  attackerRatingBefore:integer("attacker_rating_before").notNull(),
  defenderRatingBefore:integer("defender_rating_before").notNull(),
  attackerWon:integer("attacker_won"),
  attackerDelta:integer("attacker_delta").notNull().default(0),
  defenderDelta:integer("defender_delta").notNull().default(0),
  status:text("status").notNull().default("pending"),
  expiresAt:text("expires_at").notNull(),
  createdAt:text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  finishedAt:text("finished_at"),
},t=>[
  index("game_arena_battles_attacker").on(t.attackerId,t.createdAt),
  index("game_arena_battles_defender").on(t.defenderId,t.createdAt),
]);
