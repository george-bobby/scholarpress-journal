import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { authTables } from '@convex-dev/auth/server';

const applicationTables = {
	profiles: defineTable({
		userId: v.id('users'),
		firstName: v.string(),
		lastName: v.string(),
		email: v.string(),
		role: v.union(
			v.literal('author'),
			v.literal('reviewer'),
			v.literal('editor'),
			v.literal('admin'),
			v.literal('reader')
		),
		affiliation: v.optional(v.string()),
		orcid: v.optional(v.string()),
		bio: v.optional(v.string()),
		expertise: v.optional(v.array(v.string())),
		isActive: v.optional(v.boolean()),
	})
		.index('by_user', ['userId'])
		.index('by_role', ['role']),

	journals: defineTable({
		name: v.string(),
		description: v.string(),
		category: v.string(),
		issn: v.optional(v.string()),
		impactFactor: v.optional(v.number()),
		isActive: v.boolean(),
		editorId: v.optional(v.id('users')),
		submissionGuidelines: v.optional(v.string()),
		reviewProcess: v.optional(v.string()),
		articlesCount: v.optional(v.number()),
		publisher: v.optional(v.string()),
		openAccess: v.optional(v.boolean()),
		subjects: v.optional(v.array(v.string())),
		website: v.optional(v.string()),
	})
		.index('by_category', ['category'])
		.index('by_editor', ['editorId'])
		.searchIndex('search_journals', {
			searchField: 'name',
			filterFields: ['category'],
		}),

	articles: defineTable({
		title: v.string(),
		abstract: v.string(),
		authors: v.array(v.string()),
		keywords: v.array(v.string()),
		category: v.string(),
		journalName: v.string(),
		journalId: v.optional(v.id('journals')),
		volume: v.optional(v.string()),
		issue: v.optional(v.string()),
		pages: v.optional(v.string()),
		publishedDate: v.number(),
		doi: v.optional(v.string()),
		isOpenAccess: v.boolean(),
		price: v.optional(v.number()),
		downloadCount: v.number(),
		citationCount: v.number(),
		htmlContent: v.optional(v.string()),
		pdfUrl: v.optional(v.string()),
		crossrefData: v.optional(
			v.object({
				references: v.number(),
				citedBy: v.number(),
			})
		),
	})
		.index('by_category', ['category'])
		.index('by_journal', ['journalId'])
		.index('by_published_date', ['publishedDate'])
		.index('by_open_access', ['isOpenAccess'])
		.searchIndex('search_articles', {
			searchField: 'title',
			filterFields: ['category', 'isOpenAccess', 'journalName'],
		}),

	manuscripts: defineTable({
		title: v.string(),
		abstract: v.string(),
		keywords: v.array(v.string()),
		coAuthors: v.optional(v.array(v.string())),
		authorId: v.id('users'),
		journalCategory: v.string(),
		journalId: v.optional(v.id('journals')),
		status: v.union(
			v.literal('draft'),
			v.literal('submitted'),
			v.literal('under_review'),
			v.literal('revision_requested'),
			v.literal('accepted'),
			v.literal('rejected'),
			v.literal('published')
		),
		submissionDate: v.number(),
		lastUpdated: v.number(),
		manuscriptFileId: v.optional(v.id('_storage')),
		reviewerComments: v.optional(v.string()),
		editorNotes: v.optional(v.string()),
		doi: v.optional(v.string()),
		assignedEditorId: v.optional(v.id('users')),
		reviewDeadline: v.optional(v.number()),
		priority: v.optional(
			v.union(v.literal('low'), v.literal('medium'), v.literal('high'))
		),
	})
		.index('by_author', ['authorId'])
		.index('by_status', ['status'])
		.index('by_journal', ['journalId'])
		.index('by_editor', ['assignedEditorId'])
		.index('by_deadline', ['reviewDeadline']),

	reviews: defineTable({
		manuscriptId: v.id('manuscripts'),
		reviewerId: v.id('users'),
		assignedDate: v.number(),
		dueDate: v.number(),
		status: v.union(
			v.literal('assigned'),
			v.literal('in_progress'),
			v.literal('completed'),
			v.literal('overdue')
		),
		recommendation: v.optional(
			v.union(
				v.literal('accept'),
				v.literal('minor_revision'),
				v.literal('major_revision'),
				v.literal('reject')
			)
		),
		comments: v.optional(v.string()),
		confidentialComments: v.optional(v.string()),
		completedDate: v.optional(v.number()),
		rating: v.optional(v.number()),
	})
		.index('by_manuscript', ['manuscriptId'])
		.index('by_reviewer', ['reviewerId'])
		.index('by_status', ['status'])
		.index('by_due_date', ['dueDate']),

	notifications: defineTable({
		userId: v.id('users'),
		type: v.union(
			v.literal('review_assigned'),
			v.literal('review_due'),
			v.literal('manuscript_status')
		),
		title: v.string(),
		message: v.string(),
		isRead: v.boolean(),
		createdAt: v.number(),
		relatedId: v.optional(v.string()),
	})
		.index('by_user', ['userId'])
		.index('by_read_status', ['userId', 'isRead']),

	bookmarks: defineTable({
		userId: v.id('users'),
		articleId: v.id('articles'),
		savedDate: v.number(),
	})
		.index('by_user', ['userId'])
		.index('by_article', ['articleId']),

	// New tables for institutional access
	institutions: defineTable({
		name: v.string(),
		domain: v.string(),
		type: v.union(
			v.literal('university'),
			v.literal('research_institute'),
			v.literal('corporate')
		),
		country: v.string(),
		contactEmail: v.string(),
		website: v.optional(v.string()),
		description: v.optional(v.string()),
		isActive: v.boolean(),
		createdAt: v.number(),
		adminId: v.id('users'),
		memberCount: v.number(),
		ssoEnabled: v.optional(v.boolean()),
		ssoUrl: v.optional(v.string()),
		ssoConfig: v.optional(
			v.object({
				provider: v.string(),
				entityId: v.string(),
				ssoUrl: v.string(),
				certificate: v.string(),
			})
		),
	})
		.index('by_domain', ['domain'])
		.index('by_admin', ['adminId']),

	institutionMembers: defineTable({
		userId: v.id('users'),
		institutionId: v.id('institutions'),
		email: v.string(),
		role: v.union(v.literal('admin'), v.literal('member')),
		status: v.union(
			v.literal('pending'),
			v.literal('active'),
			v.literal('suspended')
		),
		joinedAt: v.number(),
	})
		.index('by_user', ['userId'])
		.index('by_institution', ['institutionId'])
		.index('by_user_institution', ['userId', 'institutionId']),

	ssoSessions: defineTable({
		token: v.string(),
		email: v.string(),
		institutionId: v.id('institutions'),
		createdAt: v.number(),
		expiresAt: v.number(),
	}).index('by_token', ['token']),
};

export default defineSchema({
	...authTables,
	...applicationTables,
});
