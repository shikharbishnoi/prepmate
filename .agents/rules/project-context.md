# Project Context & Domain Model

## Core Philosophy

This is a self-hosted skill-learning and interview-prep platform built around active recall and spaced repetition (SM-2). It is designed to prevent knowledge decay.

- **NO runtime AI generation for learning content.** All lessons and interview rubrics are hand-authored static files (Markdown/YAML) ingested into the database.

## Terminology

- **Skill:** Top-level subject (e.g., "SQL", "React").
- **Topic:** A specific lesson within a Skill (e.g., "GROUP BY Basics").
- **Item:** An atomic retrieval question belonging to a Topic (Theory or Practical).
- **Study Plan (TopicSelection):** Topics the user has opted into learning.
- **ReviewState:** The SM-2 scheduling record per `(userId, topicId)`.
- **QuizSubmission:** The high-water mark record for a full Skill assessment.
- **InterviewQuestion:** A synthesis-level question with a weighted evaluation rubric.
- **InterviewSession:** The container for a mock interview attempt.

## Critical Business Logic

1. **SM-2 is Topic-Level:** Spaced repetition scheduling (`intervalDays`, `easeFactor`, `nextDueAt`) happens per _Topic_, not per _Item_.
2. **Passing Threshold:** A recall session quizzes all items in a topic. Scoring >= 75% triggers a successful SM-2 interval increase.
3. **Mastery:** A topic is marked "Completed" once `successfulRecalls >= 5`.
4. **Decoupled Engines:** Interview Session scores have _no impact_ on a topic's SM-2 `ReviewState`. They are strictly separate assessments.
