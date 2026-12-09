select *
from {{ ref('fct_store_cannibalization') }}
where store_a_id >= store_b_id
   or shared_visitors > least(store_a_visitors, store_b_visitors)
   or shared_audience_pct < 0
   or shared_audience_pct > 100
