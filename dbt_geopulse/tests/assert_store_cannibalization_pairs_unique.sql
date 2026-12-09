select store_a_id, store_b_id, count(*) as copies
from {{ ref('fct_store_cannibalization') }}
group by store_a_id, store_b_id
having count(*) > 1
