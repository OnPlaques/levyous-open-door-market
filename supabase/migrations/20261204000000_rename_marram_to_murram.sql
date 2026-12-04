-- Correct the spelling of the main shop's place name: Marram -> Murram.
update public.shops
set name = replace(name, 'Marram', 'Murram'),
    address = replace(address, 'Marram', 'Murram')
where name like '%Marram%' or address like '%Marram%';
