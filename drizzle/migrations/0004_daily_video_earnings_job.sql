create extension if not exists pg_cron;
select cron.schedule('daily-video-earnings', '30 0 * * *', $$select public._calculate_video_earnings(current_date - 1)$$);