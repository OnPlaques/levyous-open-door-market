-- Correct the spelling of the main shop's place name: Marram -> Murram.
update public.shops
set name = replace(name, 'Marram', 'Murram'),
    location = replace(location, 'Marram', 'Murram')
where name like '%Marram%' or location like '%Marram%';
