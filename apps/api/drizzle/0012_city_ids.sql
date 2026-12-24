-- Line and stop ids start with their city now. All saved ones are Varna's, whose feed was "1".
UPDATE "favourite_lines" SET "line_id" = 'varna:' || substr("line_id", 3) WHERE "line_id" LIKE '1:%';--> statement-breakpoint
UPDATE "favourite_stops" SET "stop_id" = 'varna:' || substr("stop_id", 3) WHERE "stop_id" LIKE '1:%';
