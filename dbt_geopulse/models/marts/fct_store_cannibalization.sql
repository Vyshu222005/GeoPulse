-- Pairwise shared-device overlap between existing store catchments.
-- The rate is a proxy for audience overlap, not causal sales cannibalization.

with store_visitors as (
    select distinct
        store_id,
        device_id
    from {{ ref('int_store_visits') }}
),

store_audiences as (
    select
        store_id,
        count(*) as unique_visitors
    from store_visitors
    group by store_id
),

store_pairs as (
    select
        a.store_id as store_a_id,
        b.store_id as store_b_id
    from {{ ref('stg_stores') }} as a
    inner join {{ ref('stg_stores') }} as b
        on a.store_id < b.store_id
),

shared_visitors as (
    select
        a.store_id as store_a_id,
        b.store_id as store_b_id,
        count(*) as shared_visitors
    from store_visitors as a
    inner join store_visitors as b
        on a.device_id = b.device_id
        and a.store_id < b.store_id
    group by a.store_id, b.store_id
)

select
    pairs.store_a_id,
    pairs.store_b_id,
    coalesce(shared.shared_visitors, 0) as shared_visitors,
    audience_a.unique_visitors as store_a_visitors,
    audience_b.unique_visitors as store_b_visitors,
    round(
        100.0 * coalesce(shared.shared_visitors, 0)
        / nullif(least(audience_a.unique_visitors, audience_b.unique_visitors), 0),
        1
    ) as shared_audience_pct
from store_pairs as pairs
inner join store_audiences as audience_a
    on audience_a.store_id = pairs.store_a_id
inner join store_audiences as audience_b
    on audience_b.store_id = pairs.store_b_id
left join shared_visitors as shared
    on shared.store_a_id = pairs.store_a_id
    and shared.store_b_id = pairs.store_b_id
