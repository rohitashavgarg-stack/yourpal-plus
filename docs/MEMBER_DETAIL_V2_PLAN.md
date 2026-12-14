# Member detail page, new version: the plan

Written before any code. The new page sits next to the current one: a demo panel switch picks which one shows ("Member page: Current or New"). Nothing existing is deleted.

## What the designer asked for (all of it, in order)

1. Underline tabs with icons: Overview, Activity, Progress, Plans. A badge for what is waiting.
2. Information architecture: one home per kind of data. Everything else shows a one line summary that links to it.
3. Needs you is a visible list (no swipe stack). Rows: mark session done, plan change request, reassessment due.
4. Decline a plan change request needs a message to the member. No renewal message and no renewal action anywhere.
5. Stages from the member app: Getting started, On track, Behind (amber, never red), Away, Goal reached, Account (Expiring info, Paused grey note, Suspended and Expired view only). PT or non-PT is a member type, with PT pack ending and a PT invite waiting as overlays.
6. Progress data follows the member app: calories 1,800 with a 10% band, steps 8,000, water 3 L; calories on target are green and off target are grey; extremes are named and dated; trend lines have dots; targets are dashed. Each member gets their own numbers (today every member shares one list).
7. Streak, badges and PRs from the member app: weekly streak (4 of 4 sessions keeps a week, 12 week history, 1 rest pass a month, a pause freezes it), 10 badges with earned dates and progress, best lifts (squat, bench press, deadlift).
8. Header: "Checked in" on its own line under the name, Male and age as chips, no dividers (done on the current page).
9. Floating action is the white glass button like "Book slots" (done: `glassPrimary`).
10. New header from the references: a rounded rectangle picture (not a circle), PT member as a sticker, streak as a sticker, and a cover colour picked from the picture. The references are inspiration only: nothing is copied that a trainer does not need (no followers, no mood, no sync contacts).
11. Below the header: the PR and info section stays as drawn.
12. Both versions are reachable from the demo panel.

## Build order

| # | Change | Files |
|---|---|---|
| 1 | Demo panel card "Member page": Version (New, Current) and Stage (Auto, Getting started, On track, Behind, Away, Goal reached, Paused, Expired) | `src/state/store.tsx`, `src/web/WebFrame.tsx` |
| 2 | Per member story data: stage, pace, streak, badges, PRs, trend series, picture tint | new `src/mock/memberStory.ts` |
| 3 | Header: rounded rectangle picture, PT and streak stickers, cover tint, name, checked in line, chips, glass buttons | new `src/features/member/MemberHeader.tsx` |
| 4 | Tab bar with icons and badges, sticky | new `src/features/member/MemberTabs.tsx` |
| 5 | Overview: Needs you list, stage card, streak, pack (visits for non-PT), achievements, best lifts | new `src/features/member/OverviewTab.tsx` |
| 6 | Activity: week strip, today, calories bars, earlier days | new `src/features/member/ActivityTab.tsx` |
| 7 | Progress: trends from the member app rules, strength, body, assessments, photos | new `src/features/member/ProgressTab.tsx` |
| 8 | Plans: request first, workout and diet cards with how it is going, past plans | new `src/features/member/PlansTab.tsx` |
| 9 | Decline with a message sheet | new `src/features/member/DeclineSheet.tsx` |
| 10 | The page itself picks New or Current | `src/app/member/[id].tsx` |
| 11 | Check: tsc, on screen for 4 members and every stage | none |

## Not in this pass (and why)

- Marking a session done straight from Home: it changes the Home screen, which has its own list of sessions. It is the next step once this page is approved.
- Real data: all numbers are sample data, generated per member from their goal, weight and stage. The backend replaces them.
- Light mode: not checked, as before.
