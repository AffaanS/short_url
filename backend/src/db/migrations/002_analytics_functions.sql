-- RPCs for analytics: total clicks and daily aggregation (last 30 days)
CREATE OR REPLACE FUNCTION get_link_total_clicks(p_link_id UUID)
RETURNS BIGINT AS $$
  SELECT COUNT(*)::BIGINT FROM clicks WHERE link_id = p_link_id;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION get_link_daily_clicks(p_link_id UUID)
RETURNS TABLE(day DATE, clicks BIGINT) AS $$
  SELECT (clicked_at AT TIME ZONE 'UTC')::DATE AS day, COUNT(*)::BIGINT AS clicks
  FROM clicks
  WHERE link_id = p_link_id
    AND clicked_at >= (now() AT TIME ZONE 'UTC') - INTERVAL '30 days'
  GROUP BY (clicked_at AT TIME ZONE 'UTC')::DATE
  ORDER BY day;
$$ LANGUAGE sql STABLE;
