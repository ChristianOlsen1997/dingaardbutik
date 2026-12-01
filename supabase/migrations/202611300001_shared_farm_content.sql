-- Initial migration only. Public editorial content; no credentials or personal subscriber data.
-- Existing farms, images, opening hours and storage objects are not changed.
begin;
create table if not exists public.farm_content (
  farm_id text primary key check (farm_id ~ '^[a-z0-9][a-z0-9-]*$'),
  intro text not null,
  paragraphs text[] not null default '{}',
  production jsonb not null default '{"organic":null,"spray_free":null,"grass_fed":null}'::jsonb,
  source_url text,
  published boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint farm_content_production_shape check (
    jsonb_typeof(production) = 'object' and production ?& array['organic','spray_free','grass_fed']
  )
);
alter table public.farm_content enable row level security;
revoke all on public.farm_content from anon, authenticated;
grant select on public.farm_content to anon, authenticated;
-- This table contains public directory copy only, deliberately separate from private tables.
drop policy if exists "Published farm content is readable" on public.farm_content;
create policy "Published farm content is readable" on public.farm_content for select to anon, authenticated using (published = true);
create or replace function public.farm_content_set_updated_at() returns trigger
language plpgsql set search_path = pg_catalog as $function$
begin new.updated_at = now(); return new; end;
$function$;
drop trigger if exists farm_content_updated_at on public.farm_content;
create trigger farm_content_updated_at before update on public.farm_content
for each row execute function public.farm_content_set_updated_at();
-- DO NOTHING preserves later edits if this initial migration is accidentally run twice.
insert into public.farm_content (farm_id,intro,paragraphs,production,source_url)
select x.farm_id,x.intro,x.paragraphs,x.production,x.source_url
from jsonb_to_recordset($content_seed$[
  {
    "farm_id": "baastrup-skovgaard",
    "intro": "Gr\u00e6sfodret oksek\u00f8d.",
    "paragraphs": [
      "B\u00e5strup Skovg\u00e5rd drives af familien Gl\u00f6de og har v\u00e6ret \u00f8kologisk siden 2013 og biodynamisk siden 2020. Bes\u00e6tningen omfatter Angus-kv\u00e6g og krydsninger med r\u00f8dder i g\u00e5rdens tidligere Jersey-kalveopdr\u00e6t.",
      "G\u00e5rdens produktion forbindes med afgr\u00e6sning af egne marker og naturarealer. Oksek\u00f8det s\u00e6lges som udsk\u00e6ringer og st\u00f8rre portioner gennem webbutikken, og g\u00e5rden dyrker desuden korn til m\u00f8lleriet Aurion."
    ],
    "source_url": "https://baastrupskovgaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://baastrupskovgaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://baastrupskovgaard.dk/",
        "note": "Producenten oplyser 100 % gr\u00e6sfodret oksek\u00f8d og fodring med eget wrap og h\u00f8.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "dalsgaard",
    "intro": "K\u00f8d, \u00e6g, frugt, gr\u00f8ntsager og lokal honning.",
    "paragraphs": [],
    "source_url": "https://dalsgaardilangballe.dk/om-os/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "den-lille-bondegaard",
    "intro": "K\u00f8d fra fritg\u00e5ende dyr, \u00e6g, frugt, gr\u00f8nt og lokale specialiteter.",
    "paragraphs": [],
    "source_url": "https://lillebondegaard.dk/shop/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "fjerland",
    "intro": "Frilandsfjerkr\u00e6, \u00e6g og lokale varer.",
    "paragraphs": [],
    "source_url": "https://fjerland.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://fjerland.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "fru-moellers",
    "intro": "G\u00e5rdbutik med mel, bagv\u00e6rk, slagtervarer, ismejeri og restaurant.",
    "paragraphs": [],
    "source_url": "https://frumollersmolleri.dk/mere-om-restauranten/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gartnergaarden",
    "intro": "G\u00e5rdbutik, caf\u00e9, drive-in og mosteri.",
    "paragraphs": [],
    "source_url": "https://www.ggaarhus.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://www.ggaarhus.dk/om-gartnergaarden",
        "note": "Gartnerg\u00e5rden Djurs oplyser spr\u00f8jtefri egen produktion af b\u00e6r, frugt og gr\u00f8ntsager. Det g\u00e6lder ikke automatisk alle indk\u00f8bte varer.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gothenborg",
    "intro": "\u00d8kologisk fjerkr\u00e6 og et udvalg af \u00f8kologiske f\u00f8devarer.",
    "paragraphs": [],
    "source_url": "https://gothenborg.dk/medarbejdere/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://gothenborg.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://gothenborg.dk/om-gothenborg/fjerkrae-fra-gothenborg/",
        "note": "Producenten beskriver fjerkr\u00e6, der spiser uspr\u00f8jtet kl\u00f8vergr\u00e6s. Oplysningen g\u00e6lder kl\u00f8vergr\u00e6sset p\u00e5 g\u00e5rden, ikke automatisk alt \u00f8vrigt foder.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://gothenborg.dk/om-gothenborg/fjerkrae-fra-gothenborg/",
        "note": "Producenten beskriver fjerkr\u00e6, der spiser kl\u00f8vergr\u00e6s p\u00e5 g\u00e5rden. Medtaget som delvis gr\u00e6sfodring, ikke som udelukkende gr\u00e6sfodret.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "maansson",
    "intro": "\u00d8kologiske gr\u00f8ntsager, frugt, \u00e6g og kolonialvarer.",
    "paragraphs": [],
    "source_url": "https://www.maanssons.dk/handelsbetingelser/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.maanssons.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "hedeagergaard",
    "intro": "Biodynamisk og \u00f8kologisk k\u00f8d. Bestilling via webshop; bes\u00f8g p\u00e5 g\u00e5rden aftales direkte.",
    "paragraphs": [],
    "source_url": "https://hedeager.info/kontakt/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://hedeager.info/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://hedeager.info/",
        "note": "Producenten oplyser, at kv\u00e6get kun fodres med gr\u00e6s og ikke korn. Det g\u00e6lder oksek\u00f8det, ikke gris eller fjerkr\u00e6.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "jysk-naturkoed",
    "intro": "Webshop med k\u00f8d.",
    "paragraphs": [],
    "source_url": "https://www.jysknaturkoed.dk/handelsbetingelser/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.jysknaturkoed.dk/",
        "note": "Butikken f\u00f8rer gr\u00e6sfodret kv\u00e6g. Oplysningen g\u00e6lder disse varer, ikke automatisk hele sortimentet.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "oekogaardene",
    "intro": "\u00d8kologisk k\u00f8d, \u00e6g og specialiteter. G\u00e5rdbutik og afhentning hos St. Gaasdal.",
    "paragraphs": [],
    "source_url": "https://oekogaardene.dk/pages/kontakt",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://oekogaardene.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://oekogaardene.dk/",
        "note": "Angus-kv\u00e6get fra St. Gaasdal oplyses at leve 100 % af gr\u00e6s. Butikken s\u00e6lger ogs\u00e5 varer fra andre producenter, som oplysningen ikke automatisk g\u00e6lder.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "noerregaarden",
    "intro": "K\u00f8d, gr\u00f8ntsager, \u00e6g, honning og lokale specialiteter.",
    "paragraphs": [],
    "source_url": "https://goforlocal.dk/find-lokale-foedevarer/noerregaarden",
    "production": {
      "organic": {
        "status": "pending",
        "source_url": "https://www.norregaardens.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.norregaardens.dk/vores-kod/",
        "note": "Producenten oplyser 100 % gr\u00e6sfodret Hereford-kv\u00e6g. Oplysningen g\u00e6lder oksek\u00f8det.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "baksminde",
    "intro": "\u00d8kologiske \u00e6bler, p\u00e6rer, b\u00e6r og gr\u00f8ntsager.",
    "paragraphs": [],
    "source_url": "https://baksminde.dk/kontakt/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://baksminde.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "madsens",
    "intro": "G\u00e5rdbutik med k\u00f8d og slagtervarer ved Nr. Onsild Slagtehus.",
    "paragraphs": [],
    "source_url": "https://www.madsensgaardbutik.dk/kontakt/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "omfaun",
    "intro": "Regenerativt landbrug ved Dronninglund Slot med gr\u00e6s\u00e6g og s\u00e6sonens produkter.",
    "paragraphs": [],
    "source_url": "https://omfaun.dk/pages/salgsbetingelser",
    "production": {
      "organic": {
        "status": "not-confirmed",
        "source_url": "https://omfaun.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://omfaun.dk/products/culottesteg-100-graesfodret-frossent",
        "note": "Producenten oplyser 100 % gr\u00e6sfodret oksek\u00f8d uden kraftfoder samt gr\u00e6sfodrede lam.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "raevhede",
    "intro": "G\u00e5rdbutik med k\u00f8d, vildt, charcuteri og delikatesser.",
    "paragraphs": [],
    "source_url": "https://raevhedecharcuteri.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "rosenbeck",
    "intro": "Frilandsk\u00f8d, p\u00f8lser og p\u00e5l\u00e6g. G\u00e5rdbutik og webshop.",
    "paragraphs": [
      "Rosenbeck Frilandsk\u00f8d holder til p\u00e5 Vesterg\u00e5rd n\u00e6r Dronninglund, som Peter og Rikke overtog i 2003. Her h\u00e6nger opdr\u00e6t af frilandsgrise og kalve sammen med forarbejdning af k\u00f8det og salg direkte til kunderne.",
      "K\u00f8det forarbejdes i g\u00e5rdens eget slagtelokale. Du kan handle i g\u00e5rdbutikken, bestille varer til afhentning eller k\u00f8be gennem webshoppen. Familien fremh\u00e6ver dyrenes levevilk\u00e5r og den t\u00e6tte kontakt mellem produktion og butik."
    ],
    "source_url": "https://frilandskoed.dk/om-os/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://frilandskoed.dk/respekt-for-dyrevelfaerd/",
        "note": "Kalvene gr\u00e6sser p\u00e5 marker og enge om sommeren. Medtaget som delvis gr\u00e6sfodring; g\u00e5rden beskriver ogs\u00e5 andet foder.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "dreyers",
    "intro": "\u00d8kologisk okse- og kalvek\u00f8d samt lam, gris, fjerkr\u00e6 og \u00e6g.",
    "paragraphs": [],
    "source_url": "https://xn--dreyersgrdbutik-olb.dk/kontakt/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://xn--dreyersgrdbutik-olb.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://xn--dreyersgrdbutik-olb.dk/gaardbutikken/lammekoed/",
        "note": "G\u00e5rdens f\u00e5r afgr\u00e6sser egne \u00f8kologiske marker \u00e5ret rundt. Medtaget som delvis gr\u00e6sfodring; \u00f8vrigt foder er ikke fuldt afklaret.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "holmelund",
    "intro": "Oksek\u00f8d fra g\u00e5rdens egne Welsh Black-kv\u00e6g. Dyrene f\u00e5r gr\u00e6s, h\u00f8 og wrap; slagtedyr f\u00e5r ogs\u00e5 valset havre.",
    "paragraphs": [
      "Trine og Jesper driver Holmelund med Welsh Black-kv\u00e6g og naturpleje omkring Sallinge \u00c5. Bes\u00e6tningen gr\u00e6sser p\u00e5 engarealer, som ellers ville kunne gro til med buske og tr\u00e6er.",
      "G\u00e5rdbutikkens oksek\u00f8d kommer fra egne dyr. G\u00e5rden producerer selv h\u00f8 og wrap til vinterfodringen samt havre til slagtedyrene. Arbejdet med dyrene, engene og foderet er t\u00e6t forbundet med den daglige drift."
    ],
    "source_url": "https://holmelund-ko.dk/hvem-er-vi/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://holmelund-ko.dk/vores-dyr/",
        "note": "G\u00e5rden oplyser, at h\u00f8 og wrap kommer fra uspr\u00f8jtede engarealer, og at egen havre heller ikke spr\u00f8jtes. Oplysningen g\u00e6lder kv\u00e6gets foder.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://holmelund-ko.dk/vores-dyr/",
        "note": "Kv\u00e6get gr\u00e6sser og f\u00e5r h\u00f8 eller wrap samt egen havre. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "hoekildegaard",
    "intro": "Oksek\u00f8d, grisek\u00f8d og lammek\u00f8d.",
    "paragraphs": [],
    "source_url": "https://hoekildegaard.dk/kontakt",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "palleshavegaard",
    "intro": "\u00d8kologiske gr\u00f8ntsager, k\u00f8d, mel, most og biodynamiske produkter.",
    "paragraphs": [],
    "source_url": "https://palleshavegaard.dk/kontakt/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://palleshavegaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "steensgaard",
    "intro": "Herreg\u00e5rd med k\u00f8d, oste og delikatesser. Se hjemmesiden for aktuelle salgsmuligheder.",
    "paragraphs": [],
    "source_url": "https://steensgaard.dk/information/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://steensgaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://steensgaard.dk/om-os/",
        "note": "G\u00e5rdens R\u00f8d Angus gr\u00e6sser om sommeren og fodres med gr\u00e6s om vinteren. Oplysningen g\u00e6lder oksek\u00f8det.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "verningelund",
    "intro": "Oksek\u00f8d fra egne \u00f8kologiske dyr, p\u00f8lser, p\u00e5l\u00e6g og m\u00e6lk. Kontakt helst g\u00e5rden via SMS.",
    "paragraphs": [],
    "source_url": "https://verningelund.dk/kontakt-os/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://verningelund.dk/om-verningelund/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "abildskaer",
    "intro": "\u00d8kologisk k\u00f8d fra familieg\u00e5rden.",
    "paragraphs": [
      "Abildsk\u00e6r er et familielandbrug ved R\u00f8dding, hvor flere generationer tager del i hverdagen. Br\u00f8drene Joakim og Tobias k\u00f8bte g\u00e5rden i 2016, og produktionen omfatter blandt andet Galloway-kv\u00e6g, grise, lam, kyllinger og \u00e6g.",
      "G\u00e5rdbutikken samler r\u00e5varer fra g\u00e5rdens egne dyr. Galloway-bes\u00e6tningen er en del af arbejdet med afgr\u00e6sning og naturpleje, og g\u00e5rden leverer ogs\u00e5 produkter til restauranter og andre professionelle k\u00f8kkener."
    ],
    "source_url": "https://abildskaergaard.dk/om-os/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://abildskaergaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://abildskaergaard.dk/",
        "note": "Producenten oplyser, at g\u00e5rden drives uden spr\u00f8jtemidler og pesticider. Oplysningen g\u00e6lder g\u00e5rdens dyrkning; den er ikke en analyse af alle varer.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://abildskaergaard.dk/okse/",
        "note": "Galloway-kv\u00e6get oplyses at leve af gr\u00e6s, urter og h\u00f8 fra egne marker. Oplysningen g\u00e6lder oksek\u00f8det.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "fiskbaek",
    "intro": "\u00c6g fra fritg\u00e5ende h\u00f8ns, pasteuriseret m\u00e6lk, \u00e6blemost og honning ved Gr\u00e5sten Landbrugsskole.",
    "paragraphs": [],
    "source_url": "https://gl.dk/fiskbaek-gaardbutik/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gram-slot",
    "intro": "G\u00e5rdbutik med m\u00e6lk, mel, k\u00f8d, kartofler, p\u00f8lser og ost.",
    "paragraphs": [],
    "source_url": "https://goforlocal.dk/find-lokale-foedevarer/gram-slot-gaardbutik",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.gramslot.dk/landbrug",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "koed-og-ko",
    "intro": "Gr\u00e6sfodret oksek\u00f8d, \u00e6g, gris og lam. G\u00e5rden ligger i \u00d8ster Sottrup.",
    "paragraphs": [],
    "source_url": "https://www.koedogko.dk/kontakt",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.koedogko.dk/om-os",
        "note": "Kreaturerne oplyses at leve udelukkende af gr\u00e6s, h\u00f8 og wrap efter m\u00e6lkekalvestadiet.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "varde-aadal",
    "intro": "\u00d8kologisk lam, gris, fjerkr\u00e6, \u00e6g og ost.",
    "paragraphs": [],
    "source_url": "https://www.vardeaadallam.dk/kontakt",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.vardeaadallam.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.vardeaadallam.dk/hvem-er-vi",
        "note": "F\u00e5rene sommergr\u00e6sser i Nationalpark Vadehavet. Medtaget som delvis gr\u00e6sfodring; ikke en oplysning om 100 % gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "aarstiderne",
    "intro": "\u00d8kologisk frugt og gr\u00f8nt, br\u00f8d, mejeriprodukter og kolonialvarer. Caf\u00e9 ved siden af g\u00e5rdbutikken.",
    "paragraphs": [],
    "source_url": "https://kundeservice.aarstiderne.com/da/articles/3919-vores-cafe-og-gardbutik-pa-krogerup-i-humlebaek",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://kundeservice.aarstiderne.com/da/articles/3919-vores-cafe-og-gardbutik-pa-krogerup-i-humlebaek",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "bondegaarden",
    "intro": "Oksek\u00f8d, kalvek\u00f8d, spegep\u00f8lser og grillp\u00f8lser fra g\u00e5rden i \u00d8strup.",
    "paragraphs": [],
    "source_url": "https://bondegaarden.dk/kontakt/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "dyssegaarden",
    "intro": "Frilandsk\u00f8d, fjerkr\u00e6 og andre g\u00e5rdbutiksvarer. Mulighed for onlinebestilling.",
    "paragraphs": [],
    "source_url": "https://www.dyssegaarden.com/kontakt/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "grennessminde",
    "intro": "\u00d8kologisk gartneri med gr\u00f8ntsager, planter, bagv\u00e6rk, caf\u00e9 og g\u00e5rdbutik.",
    "paragraphs": [],
    "source_url": "https://gminde.dk/abningstider/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://gminde.dk/cafe-butik-taastrup/",
        "note": "\u00d8kologien er bekr\u00e6ftet for stedets eget bageri.",
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://gminde.dk/om-grennessminde/kvalitetsmaerker/",
        "note": "Gartneriet i Taastrup oplyses dyrket uden spr\u00f8jtemidler og pesticider. Oplysningen g\u00e6lder gartneriets produktion.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "hoejgaard",
    "intro": "Hereford-oksek\u00f8d fra g\u00e5rdens egne dyr.",
    "paragraphs": [],
    "source_url": "https://hojgaard-hereford.dk/kontakt/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://hojgaard-hereford.dk/om-hoejgaard/",
        "note": "Hereford-kv\u00e6gets foder oplyses at best\u00e5 af ensileret gr\u00e6s, h\u00f8 og halm.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "stensboelgaard",
    "intro": "\u00d8kologisk oksek\u00f8d, \u00e6g og gr\u00f8ntsager fra g\u00e5rden i Kyndel\u00f8se.",
    "paragraphs": [],
    "source_url": "https://stensbolgaard.dk/gaarden/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://stensbolgaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://stensbolgaard.dk/oekologisk-juleand/",
        "note": "Producenten beskriver \u00e6nder, der spiser kl\u00f8vergr\u00e6s. Oplysningen g\u00e6lder delvis gr\u00e6sfodring af \u00e6nder.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "ryttergaarden",
    "intro": "Kartofler, \u00e6g, jordb\u00e6r, gr\u00f8ntsager og honning.",
    "paragraphs": [],
    "source_url": "https://roskilde.cylex.dk/firma/ryttergaarden/14087546.html",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "toftegaarden",
    "intro": "Bes\u00f8gsg\u00e5rd med en lille g\u00e5rdbutik, der s\u00e6lger \u00f8kologisk k\u00f8d fra egne dyr.",
    "paragraphs": [],
    "source_url": "https://toftegaarden.albertslund.dk/toftegaarden",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://toftegaarden.albertslund.dk/toftegaarden",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://toftegaarden.albertslund.dk/oekologi-og-naturpleje",
        "note": "G\u00e5rden oplyser, at der ikke anvendes spr\u00f8jtemidler p\u00e5 dens marker. Oplysningen g\u00e6lder markdriften, ikke en analyse af k\u00f8dvarerne.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "oellingegaard",
    "intro": "\u00d8kologisk m\u00e6lk og mejeriprodukter fra g\u00e5rdmejeriet.",
    "paragraphs": [],
    "source_url": "https://deokologiskemejerier.dk/wp-content/uploads/2025/08/OG-katalog-V.25.5-web.pdf",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.oellingegaard.dk/certifikater/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "fjand",
    "intro": "G\u00e5rdbutik med delikatesser, caf\u00e9, galleri og brugskunst.",
    "paragraphs": [],
    "source_url": "https://fjand-gaardbutik.dk/kontakt/aabningstider/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "fru-hansens",
    "intro": "Butik med delikatesser og caf\u00e9 i Drastrup.",
    "paragraphs": [],
    "source_url": "https://fru.dk/kontakt/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "tinnetgaard",
    "intro": "\u00d8kologisk g\u00e5rdbutik og bes\u00f8gslandbrug med k\u00f8d og produkter fra g\u00e5rden.",
    "paragraphs": [],
    "source_url": "https://www.visitdenmark.dk/danmark/explore/tinnetgaard-gaardbutik-og-besoegsgaard-gdk1132943",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://tinnetgaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://tinnetgaard.dk/kodsalg-okologisk-hereford-kvaeg/",
        "note": "Gr\u00e6s fra egne marker beskrives som en vigtig del af Hereford-kv\u00e6gets foder; der fodres ogs\u00e5 med ensileret gr\u00e6s. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "lophave",
    "intro": "Hereford-oksek\u00f8d, p\u00f8lser og tapas fra g\u00e5rden ved L\u00f8nstrup.",
    "paragraphs": [],
    "source_url": "https://lophave.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://lophave.dk/",
        "note": "Producenten beskriver eget Hereford-kv\u00e6g, der gr\u00e6sser ved Rubjerg Knude. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "kraghoejgaard",
    "intro": "Grisek\u00f8d fra frilandsgrise.",
    "paragraphs": [],
    "source_url": "https://www.visitnordvestkysten.dk/nordvestkysten/planlaeg-din-tur/kraghoejgaard-gaardbutik-gdk1158345",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "naturbruget-tranum",
    "intro": "Gr\u00f8ntsager, kartofler og b\u00e6lgfrugter.",
    "paragraphs": [],
    "source_url": "https://www.visitdenmark.nl/denemarken/reis-plannen/naturbruget-tranum-gdk1093434",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "oesterlund",
    "intro": "Biodynamisk g\u00e5rdbutik med k\u00f8d, \u00e6g, mejeriprodukter og mel.",
    "paragraphs": [],
    "source_url": "https://gudmekongensland.dk/portfolio/oesterlund-i-s/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://okodag.dk/host/naturmaelk/oesterlund-is/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "kokaergaard",
    "intro": "\u00d8kologisk grisek\u00f8d, gr\u00e6s\u00e6g, \u00e6blemost og honning.",
    "paragraphs": [],
    "source_url": "https://lokalnytkolding.dk/virksomhed/kokaergaard",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://kokaergaard.dk/gaardbutik.html",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://kokaergaard.dk/frugtplantage.html",
        "note": "\u00c6bleplantagen oplyses helt spr\u00f8jtefri. Oplysningen g\u00e6lder \u00e6blerne.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "solskin",
    "intro": "\u00d8kologiske og biodynamiske gr\u00f8ntsager, b\u00e6r og k\u00f8d fra g\u00e5rden i Taps.",
    "paragraphs": [],
    "source_url": "https://solskin.biz/om-solskin-108/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://solskin.biz/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://solskin.biz/okse-og-kalvekoed-jersey-102/",
        "note": "Jersey-kv\u00e6get oplyses kun at f\u00e5 gr\u00e6s og m\u00e6lk hos koen samt ensilage og h\u00f8 om vinteren. Oplysningen g\u00e6lder okse- og kalvek\u00f8det.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "babberup",
    "intro": "Galloway-oksek\u00f8d, lam, vildt, \u00e6g og specialiteter.",
    "paragraphs": [],
    "source_url": "https://goforlocal.dk/find-lokale-foedevarer/babberup-gammelgaard",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "stengaarden",
    "intro": "\u00d8kologiske gr\u00f8ntsager, frugt, b\u00e6r, \u00e6g og oksek\u00f8d.",
    "paragraphs": [],
    "source_url": "https://stengaardenoko.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://stengaardenoko.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://stengaardenoko.dk/pages/landbruget",
        "note": "Producenten beskriver oksek\u00f8d fra gr\u00e6sfodret kv\u00e6g. Oplysningen dokumenterer ikke i sig selv 100 % gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "lammehave",
    "intro": "Biodynamiske gr\u00f8ntsager, mel, \u00e6g og lammek\u00f8d.",
    "paragraphs": [],
    "source_url": "https://www.lammehaveoekologi.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.lammehaveoekologi.dk/",
        "note": "G\u00e5rden dyrker kl\u00f8vergr\u00e6s til f\u00e5rene, som ogs\u00e5 gr\u00e6sser p\u00e5 eng- og mosearealer. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "engmosegaard",
    "intro": "M\u00e6lk, oksek\u00f8d, grisek\u00f8d og \u00e6g fra g\u00e5rden i Sverkilstrup.",
    "paragraphs": [],
    "source_url": "https://spisekammerhalsnaes.dk/listings/engmosegaard/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "tothaven",
    "intro": "G\u00e5rdmejeri med gedeost, yoghurt og is samt caf\u00e9 og bes\u00f8gsdyr.",
    "paragraphs": [],
    "source_url": "https://spisekammerhalsnaes.dk/listings/tothaven/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://tothaven.dk/",
        "note": "Gederne spiser gr\u00e6s i udes\u00e6sonen. Oplysningen g\u00e6lder delvis gr\u00e6sfodring af malkegederne, ikke alle butikkens varer.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "lindhoej",
    "intro": "Oksek\u00f8d fra g\u00e5rdens egen Dexter-bes\u00e6tning i Hjelm.",
    "paragraphs": [],
    "source_url": "https://lindhoejs-dexter.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "saxenhoej",
    "intro": "\u00d8kologisk bes\u00f8gsg\u00e5rd med g\u00e5rdbutik, k\u00f8d og s\u00e6sonens gr\u00f8ntsager.",
    "paragraphs": [],
    "source_url": "https://skole.lf.dk/kom-paa-gaardbesoeg/4990-den-oekologiske-besoegsgaard-saxenhoej/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.guldborgsund.dk/borger/handicap-psykiatri-og-misbrug/beskaeftigelse-aktivitet-laering",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "birkemosegaard",
    "intro": "\u00d8kologiske gr\u00f8ntsager, frugt, b\u00e6r og oksek\u00f8d samt delikatesser og g\u00e5rdrestaurant.",
    "paragraphs": [],
    "source_url": "https://www.visitodsherred.dk/turist/planlaeg-din-tur/birkemosegaard-gaardbutik-restaurant-gdk918243",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://birkemosegaard.dk/produkter.html",
        "note": "G\u00e5rdens hovedsortiment er \u00f8kologisk/biodynamisk. Enkelte varer, bl.a. honning og for\u00e5rsruller, er ikke \u00f8kologiske.",
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "oekoladen",
    "intro": "\u00d8kologiske gr\u00f8ntsager, k\u00f8d, oste, mejerivarer og kolonialvarer.",
    "paragraphs": [],
    "source_url": "https://www.smagenafvest.dk/gaardbutikker/gaardbutikken-oekoladen",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.okoladen.dk/index.php/omklubben/landbrug",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.okoladen.dk/index.php/omklubben/landbrug",
        "note": "Producenten beskriver dyr, der gr\u00e6sser hele udes\u00e6sonen. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "moellehoej",
    "intro": "S\u00e6sonens gr\u00f8ntsager, frugt og \u00e6g fra egne h\u00f8ns. G\u00e5rdbutik og caf\u00e9 i S\u00f8sum.",
    "paragraphs": [],
    "source_url": "https://smagpaanordsjaelland.dk/member/mollehoj/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "lindegaarden",
    "intro": "G\u00e5rdbutik i Hajstrup med k\u00f8d, frugt, gr\u00f8ntsager og lokale varer.",
    "paragraphs": [],
    "source_url": "https://her.dk/medlemmer/lindegaarden/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "vester-krogsgaard",
    "intro": "\u00d8kologiske kyllinger, oksek\u00f8d, grisek\u00f8d og \u00e6nder fra Thy.",
    "paragraphs": [],
    "source_url": "https://www.vesterkrogsgaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.vesterkrogsgaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.vesterkrogsgaard.dk/",
        "note": "G\u00e5rdens kreaturer gr\u00e6sser p\u00e5 engen fra april til november. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "horstmann",
    "intro": "Oksek\u00f8d og \u00e6g. Landbrug med kv\u00e6g, f\u00e5r, h\u00f8ns og grise.",
    "paragraphs": [],
    "source_url": "https://www.facebook.com/p/Horstmann-Natural-Farming-61575785631710/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "vestkystens",
    "intro": "Oksek\u00f8d, lokale oste, hjemmebag og is. G\u00e5rdbutik og caf\u00e9 ved S\u00f8ndervig.",
    "paragraphs": [],
    "source_url": "https://www.smagenafvest.dk/gaardbutikker/vestkystens-gaardbutik",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "dalhoejgaard",
    "intro": "G\u00e5rdbutik og gartneri med s\u00e6sonvarer, blomster og planter.",
    "paragraphs": [],
    "source_url": "https://www.krak.dk/dalh%C3%B8jgaard%2Bsaksk%C3%B8bing/66817064/firma",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "sommergroent",
    "intro": "Gartneri med s\u00e6sonens gr\u00f8ntsager.",
    "paragraphs": [],
    "source_url": "https://www.krak.dk/sommergr%C3%B8nt%2Bhadsten/66861344/firma",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "alsoe",
    "intro": "Krogmodnet oksek\u00f8d fra Limousinekv\u00e6g, som gr\u00e6sser ved Maribos\u00f8erne.",
    "paragraphs": [],
    "source_url": "https://muldlollandfalster.dk/wp-content/uploads/2021/10/Muld-2021_Dansk-LF.pdf",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "diddesminde",
    "intro": "Kylling og oksek\u00f8d samt planter og \u00e5rstidens blomster.",
    "paragraphs": [],
    "source_url": "https://direktefragaarden.dk/producent/diddesminde-gaardbutik",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "den-glade-bondemand",
    "intro": "K\u00f8d, \u00e6g, gr\u00f8ntsager og lokale r\u00e5varer.",
    "paragraphs": [
      "Bag Den Glade Bondemand st\u00e5r Keld Jonstrup og g\u00e5rden S\u00f8nderlund ved S\u00f8nder Saltum. Her drives et mindre, regenerativt landbrug med blandt andet malkek\u00f8er, limousinekv\u00e6g, grise og fjerkr\u00e6.",
      "Dyrene er ude hver dag, og g\u00e5rdens forskellige dele arbejder sammen: halm bliver til kompost, og gr\u00f8ntsager dyrkes til vejboden. G\u00e5rdbutikken og vejboden giver mulighed for at k\u00f8be varer fra et landbrug, som ogs\u00e5 er kendt fra TV2 Nords udsendelser."
    ],
    "source_url": "https://dengladebondemand.dk/om",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://dengladebondemand.dk/om",
        "note": "G\u00e5rden oplyser, at den drives uden spr\u00f8jtning. Det g\u00e6lder g\u00e5rdens dyrkning og markdrift.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://blokhus.dk/spegepoelser-og-oksegriller-hitter/",
        "note": "Producenten beskriver dyr, der f\u00e5r gr\u00e6s og h\u00f8. Medtaget som delvis gr\u00e6sfodring; ikke en oplysning om 100 % gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "hvolbaekgaard",
    "intro": "\u00c6g fra g\u00e5rden i Hvolb\u00e6k.",
    "paragraphs": [],
    "source_url": "https://www.krak.dk/hvolb%C3%A6kgaard%2B%C3%B8ko%C3%A6g%2Baps%2Bskanderborg/301602753/firma",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "det-var-soerens",
    "intro": "Lille landbrug med salg af k\u00f8d.",
    "paragraphs": [],
    "source_url": "https://www.facebook.com/detvarsorens",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "bakkemosegaard",
    "intro": "Oksek\u00f8d fra g\u00e5rden i Ravnsby.",
    "paragraphs": [],
    "source_url": "https://www.findmenukort.dk/bakkemosegaard-ravnsborgvej-31-4943-torrig-l/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "moen-is",
    "intro": "Ismejeri og g\u00e5rdbutik p\u00e5 M\u00f8n med is fra g\u00e5rdens egen m\u00e6lk, frisk m\u00e6lk og lokale specialiteter.",
    "paragraphs": [],
    "source_url": "https://www.moen-is.dk/kontakt",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gartneriet-roedmose",
    "intro": "Biodynamiske og \u00f8kologiske gr\u00f8ntsager og frugt. Vejbod ved gartneriet i Tiufk\u00e6r samt torvesalg.",
    "paragraphs": [],
    "source_url": "https://www.roedmose.dk/biodynamiskgartneri/gartneriets-historie",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.roedmose.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "bodebjergvej-42",
    "intro": "\u00d8kologisk oksek\u00f8d og lammek\u00f8d fra g\u00e5rdens egne dyr samt most, marmelade og lokale specialiteter p\u00e5 Vestfyn.",
    "paragraphs": [],
    "source_url": "https://www.bodebjergvej.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.bodebjergvej.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "toftegaards-oerbaek",
    "intro": "Gr\u00e6sfodret oksek\u00f8d fra naturplejekv\u00e6g p\u00e5 Fyn. Udsk\u00e6ringer, k\u00f8dpakker og spegep\u00f8lser; bestilling og levering efter aftale.",
    "paragraphs": [
      "Toftegaards G\u00e5rdbutik p\u00e5 Fyn s\u00e6lger oksek\u00f8d fra skotsk h\u00f8jlandskv\u00e6g, der indg\u00e5r i naturpleje p\u00e5 blandt andet v\u00e5domr\u00e5der og kuperede arealer. K\u00f8det tilbydes b\u00e5de som enkelte udsk\u00e6ringer og i st\u00f8rre k\u00f8dpakker.",
      "Der kan bestilles spegep\u00f8lser og k\u00f8d til afhentning eller levering. G\u00e5rden arrangerer ogs\u00e5 bes\u00f8g og guidede ture, hvor man kan h\u00f8re om dyrene og arbejdet med naturarealerne. Bes\u00f8g aftales med producenten."
    ],
    "source_url": "https://toftegaards-gaardbutik.dk/oekologisk-koed-fyn/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://toftegaards-gaardbutik.dk/oekologisk-koed-fyn/",
        "note": "Producenten oplyser, at kv\u00e6get gr\u00e6sser p\u00e5 uspr\u00f8jtede arealer og vinterfodres med gr\u00e6s fra uspr\u00f8jtede arealer. Oplysningen g\u00e6lder kv\u00e6gets arealer og foder.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://toftegaards-gaardbutik.dk/oekologisk-koed-fyn/",
        "note": "Producenten oplyser full-grass-fed naturplejekv\u00e6g. Oplysningen g\u00e6lder oksek\u00f8det.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "stald-kaersgaard",
    "intro": "G\u00e5rdbutik p\u00e5 T\u00e5singe med okse- og kalvek\u00f8d fra Herefordkv\u00e6g, lammek\u00f8d, honning, most og garn.",
    "paragraphs": [],
    "source_url": "https://aabentlandbrug.dk/besoeg-en-gaardbutik/kort/stald-kaersgaard-gaardbutik/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "fuglhoejgaard",
    "intro": "K\u00f8d fra g\u00e5rdens frilandsgrise samt p\u00f8lser og p\u00e5l\u00e6g. Bestil i webshoppen og se mulighederne for afhentning og levering.",
    "paragraphs": [],
    "source_url": "https://www.fuglhojgaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://www.fuglhojgaard.dk/pages/garden",
        "note": "G\u00e5rden oplyser, at jorden drives uden spr\u00f8jtemidler og kunstg\u00f8dning. Det g\u00e6lder markdriften og er ikke en garanti for alt indk\u00f8bt foder eller alle varer.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "fuglsanggaard",
    "intro": "G\u00e5rdbutik og selvplukhave i Roneklint med s\u00e6sonens b\u00e6r, gr\u00f8ntsager og krydderurter samt syltet\u00f8j, saft og is med egne b\u00e6r.",
    "paragraphs": [
      "Fuglsanggaard i Roneklint kombinerer g\u00e5rdbutik med en selvplukhave. Her f\u00f8lger udvalget havens s\u00e6son med b\u00e6r, gr\u00f8ntsager og krydderurter, som enten kan plukkes selv eller k\u00f8bes i butikken.",
      "En del af h\u00f8sten bliver til syltet\u00f8j, saft og is med egne b\u00e6r. I haven er der borde og b\u00e6nke til en pause undervejs. Selvpluk og butik er s\u00e6son\u00e5bne, s\u00e5 se de aktuelle oplysninger, inden du tager afsted."
    ],
    "source_url": "https://www.fuglsanggaard.info/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://www.fuglsanggaard.info/grdbutik",
        "note": "Egne b\u00e6r, \u00e6bler og gr\u00f8ntsager fra haven oplyses uspr\u00f8jtede. Selvpluk og g\u00e5rdbutik f\u00f8lger s\u00e6sonen.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "roenhave-slagteren",
    "intro": "Slagterbutik p\u00e5 R\u00f8nhave med fersk k\u00f8d, p\u00f8lser, p\u00e5l\u00e6g og f\u00e6rdigretter. Ogs\u00e5 webshop.",
    "paragraphs": [],
    "source_url": "https://www.ronhaveslagteren.dk/pages/contact",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.ronhaveslagteren.dk/collections/black-month-2026",
        "note": "Butikken annoncerer dansk gr\u00e6sfodret oksek\u00f8d. Det g\u00e6lder de angivne oksek\u00f8dsvarer, ikke automatisk alt k\u00f8d.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "soetofte-gaardmejeri",
    "intro": "G\u00e5rdmejeri og g\u00e5rdbutik med \u00f8kologiske mejeriprodukter, blandt andet m\u00e6lk, yoghurt og ost.",
    "paragraphs": [],
    "source_url": "https://www.xn--stoftegrdmejeri-nlb03a.dk/kontakt",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.xn--stoftegrdmejeri-nlb03a.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.xn--stoftegrdmejeri-nlb03a.dk/oksekoed",
        "note": "Producenten beskriver oksek\u00f8d fra gr\u00e6sfodrede k\u00f8er. Oplysningen g\u00e6lder oksek\u00f8det.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "fyns-graesaeg",
    "intro": "\u00c6g fra fritg\u00e5ende h\u00f8ns i mobile h\u00f8nsehuse p\u00e5 gr\u00e6s. \u00c6ggehus med salg til private ved Espe p\u00e5 Fyn.",
    "paragraphs": [],
    "source_url": "https://fynsgraesaeg.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://fynsgraesaeg.dk/",
        "note": "H\u00f8nsene s\u00f8ger gr\u00e6s og insekter som en del af deres f\u00f8de. Oplysningen g\u00e6lder delvis gr\u00e6sfodring af \u00e6gl\u00e6ggende h\u00f8ns, ikke 100 % gr\u00e6sfoder.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "roejlegaardens",
    "intro": "G\u00e5rdbutik med land\u00e6g i M\u00f8rk\u00f8v. Kontakt g\u00e5rden for aktuelt udvalg og \u00e5bningstider.",
    "paragraphs": [],
    "source_url": "https://www.findsmiley.dk/1515340",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "dm-aeg",
    "intro": "\u00c6gproducent i Vejleby p\u00e5 Lolland. Kontakt producenten eller se Facebook-gruppen for aftale om k\u00f8b og afhentning.",
    "paragraphs": [],
    "source_url": "https://www.krak.dk/dm%2B%C3%A6g%2Bi%252fs%2Br%C3%B8dby/166146312/firma",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "lf-koed",
    "intro": "Slagterbutik i V\u00e5bensted p\u00e5 Lolland med fersk k\u00f8d og forskellige udsk\u00e6ringer.",
    "paragraphs": [],
    "source_url": "https://saxby.dk/partnere/lf-koed/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "vesterborg-fjerkrae",
    "intro": "Fjerkr\u00e6 og vildt fra slagteriet p\u00e5 Lolland. Ring for aktuelt udvalg, bestilling og aftale om afhentning.",
    "paragraphs": [],
    "source_url": "https://www.tsho.dk/partnere/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gaardstoften",
    "intro": "G\u00e5rdbutik med svinek\u00f8d, p\u00f8lser, bacon og leverpostej fra egne grise samt salg af \u00e6bletr\u00e6er.",
    "paragraphs": [],
    "source_url": "https://gaardstoften.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "noergaard-charolais",
    "intro": "Oksek\u00f8d fra Charolaiskv\u00e6g ved L\u00f8nnerup Fjord. K\u00f8dkasser og udsk\u00e6ringer bestilles p\u00e5 forh\u00e5nd; aftal afhentning eller levering.",
    "paragraphs": [],
    "source_url": "https://www.foodbevg.com/DK/Thisted/679036625810147/N%C3%B8rgaard-Charolais",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "over-ugilt",
    "intro": "G\u00e5rdbutik med oksek\u00f8d, svinek\u00f8d, kylling, \u00e6g og lokale specialiteter ved Hj\u00f8rring.",
    "paragraphs": [],
    "source_url": "https://www.over-ugilt.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "skotsgaard",
    "intro": "K\u00f8d, vildt, charcuteri, ost og delikatesser fra udvalgte producenter. Ogs\u00e5 drikkevarer og gavekurve.",
    "paragraphs": [],
    "source_url": "https://skotsgaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "sandgaarden-hoeve",
    "intro": "G\u00e5rdbutik i H\u00f8ve med \u00e6g, s\u00e6sonens gr\u00f8ntsager og b\u00e6r samt k\u00f8d fra g\u00e5rdens kv\u00e6g, grise og fjerkr\u00e6.",
    "paragraphs": [],
    "source_url": "https://www.fritidsmarkedet.dk/artikel/128505-jesper-tog-turen-fra-malkeproducent-til-morten-korch",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "brodamgaard",
    "intro": "Selvbetjent g\u00e5rdbutik med s\u00e6sonens gr\u00f8ntsager og \u00e6g fra frilandsh\u00f8ns ved Vodskov.",
    "paragraphs": [],
    "source_url": "https://brodamgaard.dk/",
    "production": {
      "organic": {
        "status": "uncertain",
        "source_url": "https://brodamgaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://brodamgaard.dk/",
        "note": "Producenten oplyser gr\u00e6sfodret kv\u00e6g. Det g\u00e6lder oksek\u00f8det, ikke automatisk \u00f8vrige varer eller dokumenteret 100 % gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "hegnsholt",
    "intro": "\u00d8kologisk sm\u00e5landbrug og g\u00e5rdbutik med \u00e6g, gr\u00f8ntsager og surdejsbageri ved Lejre.",
    "paragraphs": [],
    "source_url": "https://www.hegnsholt.net/kontakt",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.hegnsholt.net/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "troldgaarden",
    "intro": "\u00d8kologisk g\u00e5rdbutik i Vedslet ved Horsens med k\u00f8d fra sortbrogede grise, gr\u00e6sfodret oksek\u00f8d, charcuteri og honning.",
    "paragraphs": [
      "I Vedslet ved Horsens har Troldgaarden indrettet g\u00e5rdbutik i en tidligere foodtruck. Butikken samler udsk\u00e6ringer fra egne sortbrogede danske landracegrise og okser samt g\u00e5rdens charcuteri.",
      "Sortimentet rummer b\u00e5de hverdagsudsk\u00e6ringer og specialiteter som salsiccia, bacon, guanciale og salamier. Der s\u00e6lges ogs\u00e5 honning fra egne bier. Udvalget f\u00f8lger produktionen, og st\u00f8rre bestillinger kan aftales direkte med g\u00e5rden."
    ],
    "source_url": "https://troldgaarden.dk/gaardbutik/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://troldgaarden.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://troldgaarden.dk/gaardbutik/",
        "note": "Producenten oplyser \u00f8kologisk gr\u00e6sfodret oksek\u00f8d. Det g\u00e6lder ikke automatisk gris eller alle \u00f8vrige varer.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "rydskovgaard",
    "intro": "Svinek\u00f8d og \u00f8kologisk oksek\u00f8d fra egne dyr samt p\u00f8lser og \u00f8kologiske kolonialvarer i g\u00e5rdbutikken.",
    "paragraphs": [],
    "source_url": "https://rydskovgaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://rydskovgaard.dk/",
        "note": "\u00d8kologien g\u00e6lder bl.a. oksek\u00f8det. G\u00e5rdens svinek\u00f8d m\u00e5 if\u00f8lge producenten ikke s\u00e6lges som \u00f8kologisk.",
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://rydskovgaard.dk/index.php/salg-af-kod/udvalg-og-priser",
        "note": "Producenten s\u00e6lger gr\u00e6sfodret oksek\u00f8d. Der oplyses ogs\u00e5 lidt korn p\u00e5 marken som tilv\u00e6nning; derfor beskrives det ikke som 100 % kornfrit.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "solhoejgaard-oekologi",
    "intro": "\u00d8kologisk svinek\u00f8d fra g\u00e5rdens egne frilandsgrise. Udsk\u00e6ringer i g\u00e5rdbutikken og halve grise efter forudbestilling.",
    "paragraphs": [],
    "source_url": "https://xn--solhjgrdkologi-qib51af.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://xn--solhjgrdkologi-qib51af.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "hallegaard",
    "intro": "G\u00e5rdbutik og p\u00f8lsemageri p\u00e5 Bornholm med k\u00f8d, spegep\u00f8lser, grillp\u00f8lser og charcuteri. Ogs\u00e5 webshop.",
    "paragraphs": [],
    "source_url": "https://hallegaard.eu/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "wagyu-bornholm",
    "intro": "Bornholmsk Wagyu-oksek\u00f8d og udsk\u00e6ringer. Producentens salgssted er Torvehal Bornholm i R\u00f8nne.",
    "paragraphs": [],
    "source_url": "https://wagyubornholm.dk/salg-af-koed/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://wagyubornholm.dk/om/",
        "note": "Kv\u00e6get gr\u00e6sser p\u00e5 lokale naturarealer om sommeren. Medtaget som delvis gr\u00e6sfodring, ikke 100 % gr\u00e6sfodret Wagyu.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "den-bornholmske-kalv",
    "intro": "G\u00e5rdbutik p\u00e5 Bornholm med kalvek\u00f8d, steaks, spegep\u00f8lser og leverpostej. Nyg\u00e5rd-Pileg\u00e5rd har ogs\u00e5 pluk-selv-blomster i s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://nygaard-pilegaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "krogsholm-frugt",
    "intro": "G\u00e5rdbutik og mosteri p\u00e5 Bornholm med frugt, gr\u00f8ntsager, \u00e6blemost, saft og marmelade. Egne afgr\u00f8der dyrkes uden spr\u00f8jtemidler.",
    "paragraphs": [
      "P\u00e5 Krogsholm p\u00e5 Bornholm har familien arbejdet med frugt, b\u00e6r og gr\u00f8ntsager siden 1992. G\u00e5rden drives uden ansatte, men med hj\u00e6lp fra familie og venner i de travleste perioder.",
      "Arbejdet sp\u00e6nder fra dyrkning og besk\u00e6ring til h\u00f8st og forarbejdning af r\u00e5varerne. I g\u00e5rdbutikken finder du blandt andet \u00e6blemost, saft og marmelade sammen med frugt og gr\u00f8nt. Nye sorter afpr\u00f8ves l\u00f8bende, s\u00e5 sortimentet udvikler sig med g\u00e5rden."
    ],
    "source_url": "https://krogsholmfrugt.dk/om-os/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://krogsholmfrugt.dk/om-os/",
        "note": "Egen frugt, b\u00e6r og gr\u00f8ntsager oplyses dyrket uden spr\u00f8jtemidler.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "henrik-obling",
    "intro": "S\u00e6sonens gr\u00f8ntsager og k\u00f8d fra g\u00e5rdens egen bes\u00e6tning.",
    "paragraphs": [],
    "source_url": "https://ikast.cylex.dk/firma/henrik-obling/12029460.html",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "hoejlund-gaardbutik",
    "intro": "G\u00e5rdbutik ved N\u00f8rre Snede. Ring for oplysninger om det aktuelle sortiment og \u00e5bningstider.",
    "paragraphs": [],
    "source_url": "https://www.krak.dk/h%C3%B8jlund%2Bg%C3%A5rdbutik%2Bn%C3%B8rre%2Bsnede/66990508/firma",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "vild-hvede",
    "intro": "\u00d8kologisk, stenkv\u00e6rnet mel fra eget mikrom\u00f8lleri, hele kerner og friskbagt br\u00f8d. G\u00e5rdbutik, bageri og webshop.",
    "paragraphs": [],
    "source_url": "https://vildhvede.com/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://vildhvede.com/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "toftegaard-oekologi",
    "intro": "\u00d8kologiske \u00e6g, k\u00f8d fra g\u00e5rdens frilandsdyr og gr\u00f8ntsager efter s\u00e6son. Familiedrevet landbrug med g\u00e5rdbutik.",
    "paragraphs": [],
    "source_url": "https://www.toftegaardokologi.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.toftegaardokologi.dk/om-os",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "soeagergaard",
    "intro": "\u00c6g, mejeriprodukter, gr\u00e6sfodret oksek\u00f8d, skovgris og honning fra regenerativt jordbrug. Bestil online til afhentning p\u00e5 g\u00e5rden eller p\u00e5 afhentningssteder i K\u00f8benhavn.",
    "paragraphs": [
      "S\u00f8agerg\u00e5rd ved Sm\u00f8rum arbejder med et alsidigt, regenerativt jordbrug. \u00c6g, mejerivarer, oksek\u00f8d, skovgris og honning kommer fra en produktion, hvor forskellige dyrehold indg\u00e5r i g\u00e5rdens samlede drift.",
      "Varerne bestilles online og hentes enten p\u00e5 g\u00e5rden eller p\u00e5 et af afhentningsstederne i K\u00f8benhavn. G\u00e5rden har ogs\u00e5 egen mejeriproduktion, og malkek\u00f8ernes foder beskrives s\u00e6rskilt fra produktionen af oksek\u00f8d."
    ],
    "source_url": "https://soeagergaard.com/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://soeagergaard.com/pages/high-welfare-virtual-farm-tour",
        "note": "Malkek\u00f8ernes gr\u00e6s, h\u00f8, wrap og lidt melasse under malkning oplyses uspr\u00f8jtet. Oplysningen g\u00e6lder malkek\u00f8ernes foder, ikke automatisk alle g\u00e5rdens varer.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://soeagergaard.com/",
        "note": "Producenten annoncerer 100 % gr\u00e6sfodret oksek\u00f8d. Malkek\u00f8ernes foder beskrives s\u00e6rskilt og omfatter ogs\u00e5 lidt melasse under malkning.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "pluk-selv-aarhus",
    "intro": "\u00d8kologisk selvpluk af jordb\u00e6r, \u00e6rter, kartofler, k\u00e5l, gr\u00e6skar og blomster efter s\u00e6son. Tjek hjemmesiden for aktuelle afgr\u00f8der og s\u00e6son\u00e5bning.",
    "paragraphs": [],
    "source_url": "https://pluk-selv.dk/aarhus/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://pluk-selv.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "noergaards-geder",
    "intro": "\u00d8kologiske gedeoste, yoghurt, pasteuriseret gedem\u00e6lk og k\u00f8d fra g\u00e5rdens dyr. Selvbetjent g\u00e5rdbutik ved familiens eget gedemejeri.",
    "paragraphs": [],
    "source_url": "https://noergaards-geder.dk/om-os/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://noergaards-geder.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://noergaards-geder.dk/om-os/",
        "note": "Gederne f\u00e5r frisk gr\u00e6s for\u00e5r og sommer samt eget foder om vinteren. Oplysningen g\u00e6lder gedemejeriets delvise gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "fam-christoffersens",
    "intro": "S\u00e6sonens frugt og gr\u00f8ntsager, kartofler og \u00e6g fra egne frilandsh\u00f8ns. Udvalget omfatter ogs\u00e5 lokal honning og \u00e6blemost.",
    "paragraphs": [],
    "source_url": "https://www.foodbevg.com/DK/N%C3%A6stved/851391235009448/Fam.-Christoffersens-G%C3%A5rdbutik",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://www.foodbevg.com/DK/N%C3%A6stved/851391235009448/Fam.-Christoffersens-G%C3%A5rdbutik",
        "note": "G\u00e5rdens opslag oplyser, at egne kartofler dyrkes uden spr\u00f8jtning. Oplysningen g\u00e6lder kartoflerne og er l\u00e6st i en offentlig gengivelse af g\u00e5rdens opslag.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "buresoedal",
    "intro": "\u00d8kologisk staldd\u00f8rssalg med s\u00e6sonens gr\u00f8ntsager, blandt andet kartofler, k\u00e5l, rodfrugter, majs, gr\u00e6skar, jordb\u00e6r og \u00e6rter.",
    "paragraphs": [
      "P\u00e5 Bures\u00f8dal er kv\u00e6g og f\u00e5r en del af et mindre \u00f8kologisk landbrug, der forbinder f\u00f8devareproduktion med naturpleje. Dyrene afgr\u00e6sser enge og overdrev og er dermed med til at holde landskabet \u00e5bent.",
      "G\u00e5rden s\u00e6lger k\u00f8d fra egne dyr gennem staldd\u00f8rssalget og tilbyder ogs\u00e5 fersk k\u00f8d i st\u00f8rre portioner efter slagtning. Produktionen beskrives som langsom og gr\u00e6sbaseret med mere end 20 \u00e5rs erfaring med denne form for fodring."
    ],
    "source_url": "https://xn--buresdal-94a.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://xn--buresdal-94a.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://xn--buresdal-94a.dk/nyheder-2/",
        "note": "Producenten oplyser, at kv\u00e6get udelukkende f\u00e5r gr\u00e6s og h\u00f8 og ikke korn eller majs.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "norlin-wagyu",
    "intro": "Oksek\u00f8d fra fuldblods Wagyu og gr\u00e6sfodret kv\u00e6g. Salg annonceres via producentens nyhedsbrev; bestilling og afhentning aftales med g\u00e5rden.",
    "paragraphs": [],
    "source_url": "https://www.norlinwagyu.com/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.norlinwagyu.com/",
        "note": "Gr\u00e6sfodringen g\u00e6lder det almindelige oksek\u00f8d. Wagyu-kv\u00e6get f\u00e5r en anden, sammensat di\u00e6t.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "naturmaelk-butikken",
    "intro": "Selvbetjent mejeriudsalg med \u00f8kologiske mejeriprodukter og ost fra Naturm\u00e6lk. Gavekurve og specialbestillinger aftales p\u00e5 forh\u00e5nd.",
    "paragraphs": [],
    "source_url": "https://www.xn--naturmlk-o0a.dk/besoeg-vores-butik/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.naturmaelk.dk/faq/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "grolykke",
    "intro": "Lokale specialiteter som marmelade, syltet\u00f8j, pesto og sennep. Kontakt producenten for aktuelt udvalg og aftale om k\u00f8b p\u00e5 g\u00e5rden.",
    "paragraphs": [],
    "source_url": "https://vores-bjerringbro.dk/a/bjerringbro-mad-og-kunstmarked-byder-paa-nye-marmelader/25d4f8a3-a947-47bc-aeb6-70cfafaccb89",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "oekobo-bjoernoe",
    "intro": "Selvbetjent \u00f8kologisk g\u00e5rdbutik p\u00e5 Bj\u00f8rn\u00f8 med s\u00e6sonens gr\u00f8ntsager, \u00e6g, oksek\u00f8d, delikatesser og Skar\u00f8 is. Gr\u00f8ntkasser til afhentning i Faaborg kan bestilles hos producenten.",
    "paragraphs": [
      "\u00d8kobo kombinerer landbrug, naturpleje og g\u00e5rdbutik p\u00e5 Bj\u00f8rn\u00f8. P\u00e5 markerne dyrkes gr\u00f8ntsager, urter, b\u00e6r og blomster, mens kreaturerne afgr\u00e6sser dele af \u00f8ens naturarealer.",
      "Den selvbetjente butik samler s\u00e6sonens h\u00f8st med \u00e6g, oksek\u00f8d og udvalgte delikatesser. Der kan ogs\u00e5 bestilles gr\u00f8ntkasser til afhentning i Faaborg. Frugttr\u00e6er, b\u00e6rbuske og l\u00e6hegn indg\u00e5r i arbejdet med at skabe et mere varieret landbrug."
    ],
    "source_url": "https://www.okobo.dk/om-os",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.okobo.dk/grdbutik",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://www.okobo.dk/om-os",
        "note": "G\u00e5rden oplyser dyrkning af gr\u00f8ntsager, urter, frugt og b\u00e6r uden spr\u00f8jtegift og kunstg\u00f8dning.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.okobo.dk/om-os",
        "note": "Kv\u00e6get afgr\u00e6sser \u00f8ens naturarealer \u00e5ret rundt, og g\u00e5rden producerer eget h\u00f8. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "jordkaergaard",
    "intro": "\u00d8kologiske gr\u00f8ntsager, urter, frugt og b\u00e6r fra regenerativt minilandbrug. Vejbod med s\u00e6sonens friske r\u00e5varer og bestilling af gr\u00f8nt hos producenten.",
    "paragraphs": [
      "JordK\u00e6rG\u00e5rd er et regenerativt minilandbrug nord for Silkeborg med gr\u00f8ntsager, urter, frugt og b\u00e6r fra egen jord. Dyrkningen bygger p\u00e5 stor variation mellem afgr\u00f8derne og hensyn til livet i jorden.",
      "Vejbodens udvalg f\u00f8lger h\u00f8sten og sp\u00e6nder over b\u00e5de bladgr\u00f8nt, rodfrugter, k\u00e5l og krydderurter. Der dyrkes ogs\u00e5 en r\u00e6kke forskellige tomater og andre drivhusafgr\u00f8der. Gr\u00f8nt kan bestilles direkte hos producenten."
    ],
    "source_url": "https://jordkaergaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://jordkaergaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://jordkaergaard.dk/",
        "note": "Det regenerative minilandbrug oplyser, at der hverken pl\u00f8jes eller spr\u00f8jtes i egen gr\u00f8ntsagsdyrkning.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "egebjerggaard-groent",
    "intro": "Gr\u00f8ntsager fra egen gravefri k\u00f8kkenhave, \u00e6g og honning. G\u00e5rdbutik med s\u00e6sonens udvalg samt k\u00f8kkenhavekurser og workshops.",
    "paragraphs": [],
    "source_url": "https://egebjerggaardgroent.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://egebjerggaardgroent.dk/produkter/g%C3%A5rdbutik/",
        "note": "Egne gr\u00f8ntsager og b\u00e6r fra den regenerative k\u00f8kkenhave oplyses dyrket spr\u00f8jtefrit.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "det-lille-oekori",
    "intro": "\u00d8kologisk mikrolandbrug med selvbetjent g\u00e5rdbutik. S\u00e6sonens gr\u00f8ntsager, \u00f8stershatte, mikrogr\u00f8nt og \u00e6g fra g\u00e5rdens h\u00f8ns.",
    "paragraphs": [],
    "source_url": "https://detlilleoekori.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://detlilleoekori.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "vores-lille-gaard",
    "intro": "\u00d8kologisk k\u00f8d fra g\u00e5rdens egne fritg\u00e5ende dyr samt \u00f8kologiske gr\u00e6s\u00e6g. G\u00e5rdbutik, webshop og \u00e6ggehytte p\u00e5 g\u00e5rdspladsen. Bes\u00f8g til k\u00f8b af k\u00f8d kan ogs\u00e5 aftales telefonisk.",
    "paragraphs": [],
    "source_url": "https://voreslillegaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://voreslillegaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://voreslillegaard.dk/regenerativt-landbrug/",
        "note": "G\u00e5rden oplyser, at dens jord er spr\u00f8jtefri. Oplysningen g\u00e6lder markdriften og er ikke en garanti for alt indk\u00f8bt foder eller alle varer.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://voreslillegaard.dk/kvaeg/",
        "note": "Producenten oplyser 100 % gr\u00e6sfodret kv\u00e6g, med \u00f8kologisk wrap om vinteren.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "ulstrup-faar",
    "intro": "G\u00e5rdbutik ved f\u00e5reavlen i Ulstrup. Ring for at h\u00f8re om lammek\u00f8d, det aktuelle udvalg og mulighederne for afhentning.",
    "paragraphs": [],
    "source_url": "https://www.findmenukort.dk/ulstrup-faar-gaardbutik-bjerredevej-27-4682-tureby/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "muuhhies",
    "intro": "Selvbetjent g\u00e5rdbutik i B\u00f8ges\u00f8 med m\u00e6lk fra g\u00e5rdens egne k\u00f8er og lokale specialiteter. Tjek butikkens aktuelle oplysninger f\u00f8r bes\u00f8get.",
    "paragraphs": [],
    "source_url": "https://www.facebook.com/profile.php?id=61589390111196",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "torup-bakkegaard-orelund",
    "intro": "S\u00e6sonens frugt og gr\u00f8ntsager fra egne marker, blandt andet asparges, kartofler og jordb\u00e6r. G\u00e5rdbutik med k\u00f8d, br\u00f8d, mel og fynske delikatesser fra lokale producenter.",
    "paragraphs": [],
    "source_url": "https://torupbakkegaard.dk/gaardbutikken/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "the-branding-garage",
    "intro": "G\u00e5rdbutik ved et hobbylandbrug med kv\u00e6g, grise, gr\u00f8ntsager og \u00e6bleplantage. Se Facebook for aktuelt udvalg og aftale om bes\u00f8g.",
    "paragraphs": [],
    "source_url": "https://www.facebook.com/thebrandinggarage",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "hjoernegaarden-dollerup",
    "intro": "G\u00e5rdbutik ved Hj\u00f8rneg\u00e5rden i Dollerup, hvor der holdes grise. Kontakt g\u00e5rden via Facebook for aktuelt udvalg og muligheder for k\u00f8b.",
    "paragraphs": [],
    "source_url": "https://www.facebook.com/profile.php?id=61593860555615",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "knudsens-oeko-graesaeg",
    "intro": "\u00d8kologiske gr\u00e6s\u00e6g i en lille selvbetjent bod p\u00e5 Baung\u00e5rdsvej. Friske \u00e6g kan hentes alle ugens dage; se Facebook for aktuelle oplysninger.",
    "paragraphs": [],
    "source_url": "https://www.facebook.com/Knudsens-Gr%C3%A6s%C3%86g-103854182616524/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.facebook.com/profile.php?id=100089791791313",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://www.facebook.com/profile.php?id=100089791791313",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "den-groenne-vogn",
    "intro": "S\u00e6sonens friske gr\u00f8ntsager fra egen dyrkning ved L\u00f8nstrup, blandt andet tomater, guler\u00f8dder og kartofler. Se producentoversigten for aktuelle oplysninger f\u00f8r bes\u00f8get.",
    "paragraphs": [],
    "source_url": "https://vendsysselfoedevarer.dk/frugt_og_groent/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "grantoftegaard",
    "intro": "\u00d8kologiske gr\u00f8ntsager fra g\u00e5rdens egne marker s\u00e6lges fra en selvbetjent stadevogn i Pederstrup. Udvalget f\u00f8lger s\u00e6sonen. \u00c5ben bes\u00f8gsg\u00e5rd og social\u00f8konomisk virksomhed.",
    "paragraphs": [],
    "source_url": "https://grantoftegaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://grantoftegaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://grantoftegaard.dk/besoeg-os/oekologiske-groentsager/",
        "note": "G\u00e5rdens egne gr\u00f8ntsager oplyses dyrket uden spr\u00f8jtning mod skadedyr og ukrudt.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "enemaerkegaards-hereford",
    "intro": "Oksek\u00f8d fra g\u00e5rdens egne Herefordkv\u00e6g samt leverpostej, grillp\u00f8lser og spegep\u00f8lser. K\u00f8det s\u00e6lges vakuumpakket og frosset.",
    "paragraphs": [],
    "source_url": "https://aabentlandbrug.dk/besoeg-en-gaardbutik/kort/gaardbutikken-enemaerkegaards-hereford/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "klippingegaard",
    "intro": "G\u00e5rdbutik p\u00e5 Stevns med gr\u00f8ntsager fra g\u00e5rdens egen dyrkning. Udvalget f\u00f8lger s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://www.klippingegaard.dk/visit",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "noerbys-groentsager",
    "intro": "\u00d8kologisk g\u00e5rdbutik p\u00e5 Stevns med \u00e5rstidens gr\u00f8ntsager, kartofler og jordb\u00e6r fra egen produktion.",
    "paragraphs": [],
    "source_url": "https://norbysgrontsager.dk/kontakt/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://norbysgrontsager.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "maarager-gaardbutik",
    "intro": "Kalvek\u00f8d fra eget kv\u00e6g, \u00e6g, s\u00e6sonens gr\u00f8ntsager samt hjemmelavet marmelade, saft og syltede produkter med og uden sukker. Gr\u00f8nk\u00e5lsboller til jul.",
    "paragraphs": [],
    "source_url": "https://danskegaarde.dk/maarager-gardbutik",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "knabegaarden",
    "intro": "Familiedrevet g\u00e5rdbutik med gr\u00f8nne, hvide og violette asparges, kartofler, rabarber og andre s\u00e6songr\u00f8ntsager. S\u00e6son\u00e5ben typisk fra slutningen af april til Sankt Hans, afh\u00e6ngigt af vejret.",
    "paragraphs": [],
    "source_url": "https://www.knabegaarden.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "solkaergaard",
    "intro": "G\u00e5rdbutik ved Kv\u00e6rs med oksek\u00f8d fra g\u00e5rdens egne Angus-kv\u00e6g. Mulighed for bestilling og forudbestilling af k\u00f8d.",
    "paragraphs": [],
    "source_url": "https://solkaergaard.dk/kontakt/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://solkaergaard.dk/vare/nyretapper-hanger-steak-graesfodret-koedkvaeg-koeb/",
        "note": "Producenten oplyser 100 % gr\u00e6sfodret Angus-kv\u00e6g, uden korn og majs.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "tranum-oekobrug",
    "intro": "Landbrug med g\u00e5rdbutik, der s\u00e6lger oksek\u00f8d fra egne dyr og gr\u00e6s\u00e6g fra h\u00f8ns i et mobilt h\u00f8nsehus. Samarbejder med nabog\u00e5rden Naturbruget Tranum om s\u00e6dskifte. \u00c5bent efter aftale.",
    "paragraphs": [],
    "source_url": "https://vendsysselfoedevarer.dk/koed-og-fjerkrae/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "treshoeje-gaardbutik",
    "intro": "G\u00e5rdbutik ved Holms\u00f8 Hede med Galloway-oksek\u00f8d, Limousine-oksek\u00f8d, frilandsfjerkr\u00e6 samt surdejsbr\u00f8d og kager fra eget mikrobageri.",
    "paragraphs": [],
    "source_url": "https://www.visitdenmark.dk/danmark/explore/treshoeje-gaardbutik-gdk1122459",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "fuglebjerggaard",
    "intro": "G\u00e5rdbutik med gr\u00f8ntsager, frugt, k\u00f8d, syltevarer og krydderier samt planter og fr\u00f8. Udvalget f\u00f8lger s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://www.fuglebjerggaard.dk/gaardbutik/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "stevninggaard-frugt-og-baer",
    "intro": "Frugtplantage med staldd\u00f8rssalg af s\u00e6sonens frugt og gr\u00f8ntsager samt mulighed for selvpluk.",
    "paragraphs": [],
    "source_url": "https://stevninggaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "hasagergaard",
    "intro": "G\u00e5rdbutik med kartofler, jordb\u00e6r og varer fra landbruget. Udvalget f\u00f8lger s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://hasagergaard.dk/forside.aspx",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "kroghs-groent",
    "intro": "G\u00e5rdbutik med jordb\u00e6r, \u00e6rter, kartofler og asparges fra egne marker samt \u00f8vrige s\u00e6sonvarer.",
    "paragraphs": [],
    "source_url": "https://kroghs-groent.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "elmegaarden",
    "intro": "G\u00e5rdbutik med ost og andre produkter fra g\u00e5rdens eget mejeri.",
    "paragraphs": [],
    "source_url": "https://elmegaarden.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://elmegaarden.dk/elmegaarden/",
        "note": "G\u00e5rden oplyser, at de milj\u00f8f\u00f8lsomme arealer, hvor Hereford-kv\u00e6get gr\u00e6sser, ikke m\u00e5 spr\u00f8jtes. Oplysningen g\u00e6lder disse arealer, ikke automatisk alle marker eller varer.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://elmegaarden.dk/elmegaarden/",
        "note": "Hereford-bes\u00e6tningen gr\u00e6sser p\u00e5 g\u00e5rdens milj\u00f8f\u00f8lsomme arealer. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "hestehavegaard-frugtplantage",
    "intro": "Frugtplantage med g\u00e5rdbutik, der s\u00e6lger \u00e6bler, p\u00e6rer, most og s\u00e6sonens \u00f8vrige frugt og gr\u00f8nt.",
    "paragraphs": [],
    "source_url": "https://hestehavefrugt.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://hestehavefrugt.dk/jordbaer/",
        "note": "Producenten oplyser 100 % spr\u00f8jtefri jordb\u00e6r. Oplysningen g\u00e6lder jordb\u00e6rrene, ikke automatisk plantagens \u00f8vrige frugt.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "rishoejgaard",
    "intro": "Familiedrevet g\u00e5rdbutik med frugt, gr\u00f8ntsager, \u00e6g og kolonialvarer samt planter og lokale h\u00e5ndv\u00e6rksprodukter.",
    "paragraphs": [],
    "source_url": "https://rishoejgaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "paradiset",
    "intro": "G\u00e5rdbutik og staldd\u00f8rssalg med s\u00e6sonens gr\u00f8ntsager og udvalgte f\u00f8devarer.",
    "paragraphs": [],
    "source_url": "https://paradiset-gb.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "sdr-vissing-torvehal",
    "intro": "G\u00e5rdbutik med selvbetjening og et udvalg af f\u00f8devarer fra lokale producenter.",
    "paragraphs": [],
    "source_url": "https://www.torvehallen.com/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "moeltrup",
    "intro": "G\u00e5rdbutik p\u00e5 M\u00f8ltrup med k\u00f8d, p\u00f8lser og varer fra stedets eget k\u00f8kken.",
    "paragraphs": [],
    "source_url": "https://www.moltrup.dk/mad/gardbutikken",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "lystlunden",
    "intro": "G\u00e5rdbutik med jordb\u00e6r og kartofler. Udvalget f\u00f8lger h\u00f8sts\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://lystlunden.dk",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "krastrupsoegaard",
    "intro": "G\u00e5rdbutik med k\u00f8d, k\u00f8dpakker og tilberedte madvarer.",
    "paragraphs": [
      "Hos Krastrups\u00f8gaard i Sk\u00f8rping m\u00f8des g\u00e5rdbutik, slagterh\u00e5ndv\u00e6rk og madlavning. Sortimentet sp\u00e6nder fra enkelte udsk\u00e6ringer og k\u00f8dpakker til f\u00e6rdigretter, der kan varmes hjemme.",
      "Der tilbydes ogs\u00e5 grillpakker og mad ud af huset til st\u00f8rre og mindre selskaber. Butikken l\u00e6gger v\u00e6gt p\u00e5 dialogen om r\u00e5varer og udsk\u00e6ringer, s\u00e5 b\u00e5de hverdagens m\u00e5ltider og festmenuen kan sammens\u00e6ttes efter behov."
    ],
    "source_url": "https://krastrupsoegaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "thy-gaardbutik",
    "intro": "G\u00e5rdbutik med hjemmelavet marmelade og syltede produkter. Udvalget varierer med \u00e5rstiden.",
    "paragraphs": [],
    "source_url": "https://thygaardbutik.dk",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "birkemosehus",
    "intro": "G\u00e5rdbutik med lammek\u00f8d og produkter af uld og skind fra g\u00e5rdens f\u00e5rehold.",
    "paragraphs": [],
    "source_url": "https://birkemosehus.dk",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://birkemosehus.dk",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "adamsgaarden",
    "intro": "Familiedrevet g\u00e5rdbutik med kartofler, jordb\u00e6r, gr\u00f8ntsager og s\u00e6sonvarer.",
    "paragraphs": [],
    "source_url": "https://www.adamsgaarden.dk",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "sidinge",
    "intro": "G\u00e5rdbutik ved frugtplantagen med egne produkter og udvalgte f\u00f8devarer.",
    "paragraphs": [],
    "source_url": "https://sidinge.dk",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "oestergaard-frugt-most",
    "intro": "G\u00e5rdbutik ved frugtplantagen med \u00e6bler, p\u00e6rer, most og honning. Frugtsalget f\u00f8lger s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://oefm.dk",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "esromgaard",
    "intro": "G\u00e5rdsalg med jordb\u00e6r, kartofler og asparges fra g\u00e5rdens marker. S\u00e6son\u00e5bent.",
    "paragraphs": [],
    "source_url": "https://esromgaard.dk",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "rokkedysse",
    "intro": "G\u00e5rdbutik ved b\u00e6rplantagen med s\u00e6sonens b\u00e6r og frugt. Butikken er s\u00e6son\u00e5ben, og der tilbydes ogs\u00e5 selvpluk.",
    "paragraphs": [],
    "source_url": "https://rokkedysse.dk",
    "production": {
      "organic": {
        "status": "not-confirmed",
        "source_url": "https://rokkedysse.dk",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "koeng",
    "intro": "G\u00e5rdbutik med tomater, chili og peberfrugter i s\u00e6sonen samt planter og blomster.",
    "paragraphs": [],
    "source_url": "https://koenggaardbutik.dk",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "vibaekgaard",
    "intro": "G\u00e5rdbutik p\u00e5 M\u00f8n med kartofler, \u00e6rter og jordb\u00e6r fra egen dyrkning samt \u00f8vrige f\u00f8devarer.",
    "paragraphs": [],
    "source_url": "https://vibaekgaard.com",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "boegebjerggaard",
    "intro": "G\u00e5rdbutik med selvbetjening og hjemmelavede delikatesser.",
    "paragraphs": [],
    "source_url": "https://bogebjerggardsgaardbutik.dk",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "holistia",
    "intro": "Gartneri med g\u00e5rdbutik og s\u00e6sonvarer. Se hjemmesiden for det aktuelle udvalg.",
    "paragraphs": [],
    "source_url": "https://holistia.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://holistia.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "drivhuset",
    "intro": "G\u00e5rdbutik med gr\u00f8ntsager og mulighed for bestilling af gr\u00f8ntsagskasser. Ring inden bes\u00f8get.",
    "paragraphs": [],
    "source_url": "https://drivhuset-eva.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://drivhuset-eva.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "thy-lam",
    "intro": "G\u00e5rdbutik med lammek\u00f8d, skind og uld fra egne f\u00e5r.",
    "paragraphs": [],
    "source_url": "http://thy-lam.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "kaloe-oekologisk-gaardbutik",
    "intro": "\u00d8kologisk g\u00e5rdbutik ved Kal\u00f8 Landbrugsskole med s\u00e6sonens gr\u00f8ntsager og k\u00f8d fra skolens landbrug og lokale producenter.",
    "paragraphs": [],
    "source_url": "https://videndjurs.dk/kaloe-oekologisk-landbrugsskole/kaloe-oekologisk-gaardbutik",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://videndjurs.dk/kaloe-oekologisk-landbrugsskole/kaloe-oekologisk-gaardbutik",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "karensminde-frugtplantage",
    "intro": "Frugtplantage med g\u00e5rdbutik og selvpluk. \u00c6bler, p\u00e6rer og b\u00e6r efter s\u00e6son.",
    "paragraphs": [],
    "source_url": "https://www.karensminde-frugt.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "hopballe-moelle",
    "intro": "G\u00e5rdbutik ved Hopballe M\u00f8lle med g\u00e5rdens kyllinger og andre f\u00f8devarer.",
    "paragraphs": [],
    "source_url": "https://www.hopballe.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "lamdrup-naturkoed",
    "intro": "G\u00e5rdbutik med oksek\u00f8d fra gr\u00e6sfodret kv\u00e6g. B\u00e5de udsk\u00e6ringer og st\u00f8rre portioner efter bestilling.",
    "paragraphs": [],
    "source_url": "https://xn--lamdrupnaturkd-2qb.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://xn--lamdrupnaturkd-2qb.dk/gaardbutik/",
        "note": "Kv\u00e6g g\u00e5r p\u00e5 uspr\u00f8jtede naturarealer og f\u00e5r eget h\u00f8, halm og wrap, som ogs\u00e5 oplyses uspr\u00f8jtet. Oplysningen g\u00e6lder arealer og foder.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://xn--lamdrupnaturkd-2qb.dk/gaardbutik/",
        "note": "Kv\u00e6g oplyses at leve af gr\u00e6s og kun f\u00e5 eget h\u00f8, halm og wrap som tilskud.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "skodsboel-fjerkrae",
    "intro": "G\u00e5rdbutik med frilandsfjerkr\u00e6. Salget er s\u00e6sonbestemt; kontakt g\u00e5rden om bestilling og afhentning.",
    "paragraphs": [],
    "source_url": "https://finnh.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "melbjerggaard-groent",
    "intro": "Selvbetjent g\u00e5rdbutik med egne kartofler, s\u00e6sonens gr\u00f8ntsager og \u00e6g samt most og honning.",
    "paragraphs": [],
    "source_url": "https://goforlocal.dk/find-lokale-foedevarer/melbjerggaard-groent",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gaardens-groent",
    "intro": "G\u00e5rdbutik og selvpluk med jordb\u00e6r, kartofler og s\u00e6sonens \u00f8vrige afgr\u00f8der.",
    "paragraphs": [],
    "source_url": "https://gaardensgroent.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "peterslyst",
    "intro": "G\u00e5rdbutik med kartofler, jordb\u00e6r, gr\u00f8ntsager, \u00e6g og honning. Udvalget f\u00f8lger s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://peterslyst.com/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://peterslyst.com/udvalg",
        "note": "Producenten oplyser, at \u00e6rterne ikke spr\u00f8jtes. Oplysningen g\u00e6lder \u00e6rterne, ikke automatisk \u00f8vrige gr\u00f8ntsager.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "rosilde-hoejgaard",
    "intro": "\u00d8kologisk landbrug med g\u00e5rdbutik, kartofler og s\u00e6sonens gr\u00f8ntsager.",
    "paragraphs": [],
    "source_url": "https://rosilde-hoejgaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://rosilde-hoejgaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "kraemmergaard",
    "intro": "G\u00e5rdbutik og frilandsgartneri med kartofler, jordb\u00e6r, \u00e6bler og most fra egen produktion samt lokale specialiteter. Selvpluk i s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://kraemmergaard.dk/gaardbutik/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "graverens-groentsager",
    "intro": "G\u00e5rdbutik med hjemmeavlede gr\u00f8ntsager, kartofler og jordb\u00e6r i s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://www.graverensgroentsager.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "froelund-oekologi",
    "intro": "G\u00e5rdbutik med frugt, gr\u00f8ntsager og b\u00e6r fra egen dyrkning suppleret med varer fra andre producenter.",
    "paragraphs": [],
    "source_url": "https://xn--frlundkologi-wjbe.dk/kontakt",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "skelbjerggaard",
    "intro": "G\u00e5rdbutik med selvbetjening, kartofler, l\u00f8g, hvidl\u00f8g og s\u00e6sonens gr\u00f8ntsager. Selvpluk af jordb\u00e6r i s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://www.skelbjerggaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "frydendal-ismejeri",
    "intro": "G\u00e5rdbutik med hjemmelavet is og danske gr\u00f8ntsager i s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://frydendal-ismejeri.dk/find-vej/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "ditlevsdal-bison-farm",
    "intro": "G\u00e5rdbutik p\u00e5 bisonfarmen med bisonk\u00f8d fra egne dyr.",
    "paragraphs": [],
    "source_url": "https://ditlevsdal.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "soenderho",
    "intro": "G\u00e5rdbutik p\u00e5 Fan\u00f8 med \u00e6g, k\u00f8d og lokale specialiteter.",
    "paragraphs": [],
    "source_url": "https://sonderhogaardbutik.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://sonderhogaardbutik.dk/kvaeget-koedet/",
        "note": "Kv\u00e6get beskrives som gr\u00e6ssende p\u00e5 egne marker indtil slagtev\u00e6gt. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "fynshoved-cafe",
    "intro": "G\u00e5rdbutik og caf\u00e9 med okse- og lammek\u00f8d fra egne naturplejedyr.",
    "paragraphs": [],
    "source_url": "https://fynshovedgaardbutik.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://fynshovedgaardbutik.dk/",
        "note": "G\u00e5rden beskriver eget Galloway-kv\u00e6g og lam, der gr\u00e6sser p\u00e5 Fynshoved. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "birthesminde",
    "intro": "G\u00e5rdbutik med selvbetjent salg af k\u00f8d og charcuteri fra g\u00e5rdens egne grise og f\u00e5r.",
    "paragraphs": [],
    "source_url": "https://www.birthesminde.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.birthesminde.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gloevermosegaard",
    "intro": "G\u00e5rdbutik og bes\u00f8gslandbrug med k\u00f8d, \u00e6g og s\u00e6sonens fjerkr\u00e6. Begr\u00e6nset \u00e5bningstid; tjek f\u00f8r bes\u00f8get.",
    "paragraphs": [],
    "source_url": "https://glovermosegaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://glovermosegaard.dk/",
        "note": "Dyrene f\u00e5r gr\u00e6s, korn og h\u00f8 fra egne marker. Lammene f\u00e5r moderm\u00e6lk, gr\u00e6s og lidt korn. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "laboellegaard",
    "intro": "G\u00e5rdbutik med oksek\u00f8d og \u00e6g. Se g\u00e5rdens hjemmeside for bestilling og aktuelt udvalg.",
    "paragraphs": [],
    "source_url": "https://laboellegaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://laboellegaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://laboellegaard.dk/Webshoplaboellegaard/gaardbutiklaboellegaard/gluten--og-laktosefri.html",
        "note": "Producenten oplyser 100 % gr\u00e6sfodret biodynamisk skotsk h\u00f8jlandskv\u00e6g. Det g\u00e6lder oksek\u00f8det.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "lystbaekgaard",
    "intro": "G\u00e5rdbutik p\u00e5 f\u00e5reg\u00e5rden Lystb\u00e6kgaard med varer fra f\u00e5reholdet.",
    "paragraphs": [],
    "source_url": "https://www.lystbaekgaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "fuglehal-landbrug",
    "intro": "G\u00e5rdbutik med okse-, kalve- og lammek\u00f8d samt p\u00e5l\u00e6g fra egne dyr. Der s\u00e6lges ogs\u00e5 \u00e6g.",
    "paragraphs": [],
    "source_url": "https://www.fuglehal.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "jensen-jordbaer",
    "intro": "G\u00e5rdbutik med selvbetjening, jordb\u00e6r fra egne marker og s\u00e6sonvarer. Selvpluk tilbydes i s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://jensenjordbaer.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "faellinggaard",
    "intro": "G\u00e5rdbutik med k\u00f8d fra g\u00e5rdens skotske h\u00f8jlandskv\u00e6g samt udvalgte delikatesser.",
    "paragraphs": [],
    "source_url": "https://www.faellinggaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "rosagergaard-gaardbutik",
    "intro": "G\u00e5rdbutik med k\u00f8d og \u00e6g fra egne dyr. Vinterlukket; tjek s\u00e6son og \u00e5bning f\u00f8r bes\u00f8get.",
    "paragraphs": [],
    "source_url": "http://www.rosagergaard.com/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "klintholm-gods",
    "intro": "G\u00e5rdbutik ved Klintholm Gods med Hereford-k\u00f8d fra godsets naturplejende kv\u00e6g. S\u00e6son\u00e5bent; tjek g\u00e5rdens aktuelle \u00e5bningstider inden bes\u00f8get.",
    "paragraphs": [],
    "source_url": "https://www.klintholm.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.klintholm.dk/gaardbutik",
        "note": "Producenten beskriver eget Hereford-kv\u00e6g, som lever af gr\u00e6s og urter. Oplysningen g\u00e6lder g\u00e5rdens oksek\u00f8d.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "moellebakkegaard-gaardbutik",
    "intro": "\u00d8kologisk g\u00e5rdbutik med k\u00f8d og \u00e6g fra egne dyr.",
    "paragraphs": [],
    "source_url": "https://moellebakkegaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://moellebakkegaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://moellebakkegaard.dk/om-vores-gaard",
        "note": "G\u00e5rdens gotlandske f\u00e5r gr\u00e6sser p\u00e5 markerne. Oplysningen g\u00e6lder delvis gr\u00e6sfodring af f\u00e5rene.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "poetgaard-faareost-gaardmejeri",
    "intro": "G\u00e5rdmejeri med selvbetjent g\u00e5rdbutik, f\u00e5reoste samt k\u00f8d og p\u00f8lser fra egne lam og frilandsgrise.",
    "paragraphs": [],
    "source_url": "https://poetgaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://poetgaard.dk/produkter/ost",
        "note": "Producenten beskriver f\u00e5reoste fremstillet af h\u00f8- og gr\u00e6sningsm\u00e6lk fra egne f\u00e5r. Oplysningen g\u00e6lder f\u00e5remejeriets varer.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "lolle-frugt",
    "intro": "Frugtplantage med g\u00e5rdbutik, selvbetjening, frugt og \u00e6blemost. Mulighed for selvpluk i s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://www.lollefrugt.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "den-glade-gris",
    "intro": "G\u00e5rdbutik med k\u00f8d, p\u00f8lser og p\u00e5l\u00e6g. Tjek butikkens aktuelle \u00e5bningstider f\u00f8r bes\u00f8get.",
    "paragraphs": [],
    "source_url": "https://www.xn--grdbutikkendengladegris-k8b.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gaardagergaard",
    "intro": "G\u00e5rdbutik med selvbetjening, s\u00e6sonens frugt, most og andre produkter fra g\u00e5rden.",
    "paragraphs": [],
    "source_url": "https://www.gaardagergaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "frydenlund-slots-frugtplantage-gaardbutikken",
    "intro": "G\u00e5rdbutik ved frugtplantagen med h\u00e5ndplukket frugt, most, marmelade og is.",
    "paragraphs": [],
    "source_url": "https://www.frydenlundslot.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.frydenlundslot.dk/pages/okologi",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "frugthaven",
    "intro": "G\u00e5rdbutik med \u00e6bler og p\u00e6rer efter s\u00e6son, egen \u00e6blemost, marmelade og honning.",
    "paragraphs": [],
    "source_url": "http://www.frugtogmost.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "nybro-frugtplantage",
    "intro": "G\u00e5rdbutik ved frugtplantagen med \u00e6bler, p\u00e6rer og \u00e6blemost.",
    "paragraphs": [],
    "source_url": "https://nybrofrugt.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "ausumgaard",
    "intro": "Selvbetjent g\u00e5rdbutik ved Ausumgaard med g\u00e5rdens egne k\u00f8dvarer og mel.",
    "paragraphs": [],
    "source_url": "https://ausumgaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://ausumgaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "jordbaergaarden",
    "intro": "G\u00e5rdbutik og jordb\u00e6r-selvpluk ved Sm\u00f8rum. Udvalget f\u00f8lger s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://jordbaergaarden.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "raunsmed-fjerkraefarm",
    "intro": "G\u00e5rdbutik ved fjerkr\u00e6farmen med fjerkr\u00e6, \u00e6g og andre varer fra g\u00e5rden.",
    "paragraphs": [],
    "source_url": "https://raunsmed.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "yduns-have",
    "intro": "\u00d8kologisk g\u00e5rdbutik p\u00e5 Sams\u00f8 med selvbetjening og s\u00e6sonens gr\u00f8ntsager.",
    "paragraphs": [],
    "source_url": "https://xn--ydunshavesams-nnb.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://xn--ydunshavesams-nnb.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "holgers-jordbaer",
    "intro": "G\u00e5rdbutik med jordb\u00e6r og \u00e6rter fra egen dyrkning i s\u00e6sonen samt andre f\u00f8devarer.",
    "paragraphs": [],
    "source_url": "https://holgers.net/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "graasten-fjerkrae-gaardbutik",
    "intro": "G\u00e5rdbutik ved Gr\u00e5sten Fjerkr\u00e6 med et udvalg af fjerkr\u00e6produkter. Tjek aktuelle \u00e5bningstider.",
    "paragraphs": [],
    "source_url": "https://unghanen.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "avernakoe-gaardbutik",
    "intro": "G\u00e5rdbutik p\u00e5 Avernak\u00f8 med okse- og lammek\u00f8d, gr\u00f8ntsager og most fra egen frugtplantage.",
    "paragraphs": [],
    "source_url": "https://xn--avernak-grdbutik-lob35a.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://xn--avernak-grdbutik-lob35a.dk/lammekoed",
        "note": "Lammene gr\u00e6sser om sommeren og f\u00e5r ensilage og korn om vinteren. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "velfaerdskoed-v-karen-torben",
    "intro": "G\u00e5rdbutik p\u00e5 M\u00f8n med k\u00f8d fra g\u00e5rdens Jersey-kv\u00e6g og \u00e6g.",
    "paragraphs": [],
    "source_url": "https://xn--velfrdskd-j3a6r.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://xn--velfrdskd-j3a6r.dk/vores-gaard.php",
        "note": "Kalvene f\u00e5r hjemmedyrket gr\u00e6s og majs som grovfoder. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "lundsbjerggaard",
    "intro": "G\u00e5rdbutik med is og oksek\u00f8d fra g\u00e5rdens Jersey-k\u00f8er.",
    "paragraphs": [],
    "source_url": "https://lundsbjerggaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "bigaard-oekologisk-gartneri",
    "intro": "\u00d8kologisk gartneri med g\u00e5rdbutik, s\u00e6sonens gr\u00f8ntsager, kartofler og jordb\u00e6r.",
    "paragraphs": [],
    "source_url": "http://bigaard.dk",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "http://bigaard.dk",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "kildegaarden-highland-cattle",
    "intro": "G\u00e5rdbutik med oksek\u00f8d fra eget skotsk h\u00f8jlandskv\u00e6g.",
    "paragraphs": [],
    "source_url": "https://kildegaarden-hlc.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gartneriet-lumbygaard",
    "intro": "Gartneri med staldd\u00f8rssalg af gr\u00f8ntsager, \u00e6g og k\u00f8d fra egne dyr.",
    "paragraphs": [],
    "source_url": "https://www.lumbygaard.dk",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.lumbygaard.dk",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.lumbygaard.dk/produkter.html",
        "note": "Producenten beskriver gr\u00e6s og urter som en del af dyrenes f\u00f8de og wrap, h\u00f8 og korn om vinteren. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "haekbaek-oekologiske-frugtplantage",
    "intro": "\u00d8kologisk frugtplantage med vejbod, \u00e6bler, p\u00e6rer, jordb\u00e6r og most efter s\u00e6son.",
    "paragraphs": [],
    "source_url": "https://www.haekbaek.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.haekbaek.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://www.haekbaek.dk/",
        "note": "Frugtplantagen oplyser, at dens afgr\u00f8der dyrkes uden nogen form for pesticider eller anden kemi.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "baaring-vig-frugtplantage",
    "intro": "Familiedrevet frugtplantage med g\u00e5rdbutik, \u00e6bler, p\u00e6rer, most og selvpluk i s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://www.baaringvigfrugt.com/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "fjordvang-frugtplantage",
    "intro": "Frugtplantage med g\u00e5rdbutik og h\u00e5ndplukkede \u00e6bler og p\u00e6rer. K\u00f8r ind fra Hasmarkmosen ved nr. 18.",
    "paragraphs": [],
    "source_url": "http://www.fjordvangfrugtplantage.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "samsoe-baer",
    "intro": "G\u00e5rdbutik ved b\u00e6rproduktionen med marmelade, saft, rapsolie og snaps.",
    "paragraphs": [],
    "source_url": "https://samsobaer.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "hovedvejens-gaardbutik-nr-aaby",
    "intro": "G\u00e5rdbutik med \u00e5rstidens frugt og gr\u00f8nt fra egen avl og lokale avlere.",
    "paragraphs": [],
    "source_url": "http://www.hovedvejensgaardbutik.dk/index.html",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "thy-oekobaer",
    "intro": "\u00d8kologisk b\u00e6rplantage med ubemandet g\u00e5rdbutik, saft og sirup fra egne b\u00e6r.",
    "paragraphs": [],
    "source_url": "https://thyokobaer.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://thyokobaer.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "freerslev-kotel",
    "intro": "G\u00e5rdbutik med oksek\u00f8d fra eget kv\u00e6g, friske \u00e6g samt hjemmelavet syltet\u00f8j og saft.",
    "paragraphs": [],
    "source_url": "https://www.freerslevkotel.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "byaasgaard-gaardbutik",
    "intro": "G\u00e5rdbutik og kaffebar med egne gr\u00f8ntsager, \u00e6g og lokale f\u00f8devarer.",
    "paragraphs": [],
    "source_url": "https://byaas.dk/gaardbutik/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://byaas.dk/mikrolandbrug/",
        "note": "Mikrolandbrugets egne gr\u00f8ntsager oplyses dyrket uspr\u00f8jtet og uden kemi. Det g\u00e6lder ikke automatisk indk\u00f8bte varer.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "nystedgaard",
    "intro": "G\u00e5rdbutik med frisklagte \u00f8kologiske \u00e6g fra g\u00e5rdens egne h\u00f8ns.",
    "paragraphs": [],
    "source_url": "https://nystedgaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://nystedgaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "asgaard-alleroed",
    "intro": "G\u00e5rdsalg med gr\u00f8ntsager, \u00e6g og honning. Sortimentet f\u00f8lger s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://asgaard-alleroed.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "farmersmarket-i-helsinge",
    "intro": "G\u00e5rdbutik med k\u00f8d fra egne h\u00f8jlandskv\u00e6g, grise og lam samt \u00e6g, gr\u00f8ntsager og honning.",
    "paragraphs": [],
    "source_url": "https://www.gaardbutikken.com/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.gaardbutikken.com/",
        "note": "\u00d8kologien er bekr\u00e6ftet for g\u00e5rdens egne \u00e6g; det g\u00e6lder ikke n\u00f8dvendigvis hele sortimentet.",
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "hegnstrup-oekologisk-jordbrug",
    "intro": "G\u00e5rdbutik med \u00e6g, gr\u00f8ntsager, frugt, b\u00e6r og honning fra eget \u00f8kologisk jordbrug.",
    "paragraphs": [
      "Hegnstrup dyrker et bredt udvalg af gr\u00f8ntsager i et landskab med enge, moser, krat og overdrev. Dyrkningen tilpasses de forskellige omr\u00e5der frem for at samle alt i \u00e9n ensartet mark.",
      "Egen fr\u00f8avl er en vigtig del af arbejdet. G\u00e5rden har gennem mange \u00e5r vedligeholdt gr\u00f8ntsags- og blomstersorter og arbejder med at bevare planter, der passer til stedets jord og klima. Butikken samler gr\u00f8nt og andre varer fra jordbruget."
    ],
    "source_url": "https://www.hegnstrup.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.hegnstrup.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://www.hegnstrup.dk/",
        "note": "G\u00e5rdens egne gr\u00f8ntsager oplyses dyrket uden spr\u00f8jtning; naturlige rovinsekter og fugle bruges mod skadedyr.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "lammefjordens-spisekammer",
    "intro": "G\u00e5rdbutik med kartofler og s\u00e6sonens gr\u00f8ntsager fra Lammefjorden.",
    "paragraphs": [],
    "source_url": "https://lammefjordens-spisekammer.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "munkebjerggaard",
    "intro": "G\u00e5rdbutik med s\u00e6sonens gr\u00f8ntsager, frugt og b\u00e6r fra marken samt madvarer fra eget k\u00f8kken.",
    "paragraphs": [],
    "source_url": "https://munkebjerggaard.dk/",
    "production": {
      "organic": {
        "status": "not-confirmed",
        "source_url": "https://munkebjerggaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "astrup-gods",
    "intro": "G\u00e5rdbutik ved Astrup Gods med k\u00f8d fra vildt nedlagt p\u00e5 godsets jorder.",
    "paragraphs": [],
    "source_url": "https://astrupgods.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gaardbutikken-planter-og-pesto",
    "intro": "G\u00e5rdbutik med pesto, marmelade, sirup og chutney lavet af frugt og gr\u00f8ntsager fra egen have.",
    "paragraphs": [],
    "source_url": "https://planterogpesto.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "elkaerholm-aroniabaer",
    "intro": "G\u00e5rdbutik ved aroniaplantagen med aroniasaft og andre b\u00e6rprodukter.",
    "paragraphs": [],
    "source_url": "https://www.elkaerholm.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "oester-hegnet",
    "intro": "G\u00e5rdbutik med jordb\u00e6r, kartofler, saft og honning. Selvpluk af jordb\u00e6r i s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://oesterhegnet.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "hebbelstrupgaard-is",
    "intro": "G\u00e5rdbutik og caf\u00e9 p\u00e5 Hebbelstrupgaard med hjemmelavet is. Tjek s\u00e6son og \u00e5bningstider.",
    "paragraphs": [],
    "source_url": "https://www.hebbelstrupgaard.com/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "tvis-gaardbutik",
    "intro": "G\u00e5rdbutik med fjerkr\u00e6, herunder kyllinger og s\u00e6sonens julefjerkr\u00e6.",
    "paragraphs": [],
    "source_url": "https://tvisgaardbutik.dk",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "butik-pilti",
    "intro": "Social\u00f8konomisk g\u00e5rdbutik under Marjatta med gr\u00f8ntsager og udvalgte f\u00f8devarer.",
    "paragraphs": [],
    "source_url": "https://marjatta.dk/om-marjatta/butik-pilti/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://marjatta.dk/om-marjatta/butik-pilti/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "lindbjerggaard",
    "intro": "G\u00e5rdbutik med \u00f8kologisk oksek\u00f8d og fjerkr\u00e6.",
    "paragraphs": [],
    "source_url": "https://lindbjerggaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://lindbjerggaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://lindbjerggaard.dk/",
        "note": "Producenten oplyser gr\u00e6sfodret kv\u00e6g. Det g\u00e6lder oksek\u00f8det, ikke automatisk fjerkr\u00e6 eller alle \u00f8vrige varer.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "skovloekke",
    "intro": "G\u00e5rdbutik med kartofler, jordb\u00e6r og gr\u00f8ntsager fra eget gartneri. S\u00e6son\u00e5bent.",
    "paragraphs": [],
    "source_url": "https://skovloekke.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://skovloekke.dk/",
        "note": "Egne gr\u00f8ntsager oplyses uspr\u00f8jtede under v\u00e6kst. Jordb\u00e6r og hvidl\u00f8g beskrives ogs\u00e5 som dyrket uden spr\u00f8jtemidler.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "thorslundgaard-gaardbutik",
    "intro": "G\u00e5rdbutik med s\u00e6sonens varer fra g\u00e5rden. Se hjemmesiden for aktuelt udvalg.",
    "paragraphs": [],
    "source_url": "https://thorslundgaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gyldenlund",
    "intro": "G\u00e5rdbutik og m\u00f8lleri med mel af korn fra egen jord samt udvalgte f\u00f8devarer.",
    "paragraphs": [],
    "source_url": "https://www.gyldenlund.info/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "fridalund",
    "intro": "G\u00e5rdbutik med \u00f8kologiske gr\u00f8ntsager og \u00e6g fra g\u00e5rdens egen produktion.",
    "paragraphs": [],
    "source_url": "https://fridalund.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://fridalund.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "aakandegaard",
    "intro": "Selvbetjent g\u00e5rdbutik med gr\u00e6s\u00e6g og s\u00e6sonens frugt og gr\u00f8nt.",
    "paragraphs": [],
    "source_url": "https://aakandegaard.dk",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://aakandegaard.dk/",
        "note": "Producenten oplyser uspr\u00f8jtet squash og dyrkning uden spr\u00f8jtning af marker eller gr\u00f8ntsager. Oplysningen g\u00e6lder egen dyrkning.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "planned",
        "source_url": "https://aakandegaard.dk",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "bradstrupgaard-gaardsalg",
    "intro": "G\u00e5rdbutik med okse- og kalvek\u00f8d fra g\u00e5rdens egne dyr samt \u00e6g.",
    "paragraphs": [],
    "source_url": "https://www.bradstrupgaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "thorshoejgaard",
    "intro": "Biodynamisk g\u00e5rdbutik med lamme-, svine-, kalve- og oksek\u00f8d fra egne dyr. Udvalget afh\u00e6nger af slagtning.",
    "paragraphs": [],
    "source_url": "https://www.thorshoejgaard-biodynamisk.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.thorshoejgaard-biodynamisk.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://www.thorshoejgaard-biodynamisk.dk/",
        "note": "G\u00e5rden beskriver dyrkning uden tilf\u00f8rsel af kemikalier til jorden. Oplysningen g\u00e6lder g\u00e5rdens egen dyrkning.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://www.thorshoejgaard-biodynamisk.dk/",
        "note": "Dyrenes foder omfatter gr\u00e6s, urter, h\u00f8 og eget korn. Medtaget som delvis gr\u00e6sfodring; det g\u00e6lder ikke automatisk alle varer.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "farm-living-ged-og-groent",
    "intro": "\u00d8kologisk landbrug med g\u00e5rdbutik i Sondrup. Kontakt g\u00e5rden for det aktuelle udvalg.",
    "paragraphs": [],
    "source_url": "https://farmliving-gedoggroent.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://farmliving-gedoggroent.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "roenhoejgaard",
    "intro": "G\u00e5rdbutik med \u00f8kologiske frilands\u00e6nder og andre fjerkr\u00e6produkter.",
    "paragraphs": [],
    "source_url": "https://roenhoejgaard.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://roenhoejgaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "langemarksgaard",
    "intro": "Familiedrevet g\u00e5rdbutik med egne kartofler, frugt, gr\u00f8ntsager og krydderurter samt varer fra andre Sams\u00f8-producenter.",
    "paragraphs": [],
    "source_url": "https://www.langemarksgaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "mejnerts-gaardbutik",
    "intro": "Selvbetjent g\u00e5rdbutik med \u00f8kologisk mel, fr\u00f8, kerner, kartofler og honning.",
    "paragraphs": [],
    "source_url": "https://mejnerts.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://mejnerts.dk/mejnerts-gaardbutik/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://mejnerts.dk/fra-muld-til-mund/stenkvaernen/",
        "note": "G\u00e5rdens eget korn til mel oplyses dyrket uden pesticider og kunstg\u00f8dning. Oplysningen g\u00e6lder kornet.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "thorlin-spisested-og-gaardbutik",
    "intro": "G\u00e5rdbutik og spisested med k\u00f8d fra g\u00e5rdens grise og lam.",
    "paragraphs": [],
    "source_url": "https://www.thorlin.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "groentsagshytten",
    "intro": "Selvbetjent g\u00e5rdbutik p\u00e5 Sams\u00f8 med \u00e5rstidens lokale gr\u00f8ntsager og kartofler.",
    "paragraphs": [],
    "source_url": "https://goforlocal.dk/find-lokale-foedevarer/groentsagshytten-i-onsbjerg",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "hammersly",
    "intro": "Gr\u00f8ntsagslandbrug med g\u00e5rdbutik og s\u00e6sonens friskh\u00f8stede gr\u00f8ntsager.",
    "paragraphs": [],
    "source_url": "https://www.hammersly.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.hammersly.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "kildegaardbutik",
    "intro": "G\u00e5rdbutik og vejbod med kartofler, jordb\u00e6r, gr\u00f8ntsager og most. Udvalget f\u00f8lger s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://www.kildegaardbutik.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "guldager-highland-cattle",
    "intro": "G\u00e5rdbutik med oksek\u00f8d fra skotsk h\u00f8jlandskv\u00e6g og produkter fra eget slagteri.",
    "paragraphs": [],
    "source_url": "https://www.guldagerhighlandcattle.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "havredal-gaardbutik",
    "intro": "Social\u00f8konomisk g\u00e5rdbutik med gr\u00f8ntsager og k\u00f8d fra Havredals landbrug.",
    "paragraphs": [],
    "source_url": "https://havredal.dk/havredal-gaardbutik/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://havredal.dk/havredal-gaardbutik/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "peters-gartneri",
    "intro": "\u00d8kologisk g\u00e5rdbutik med gr\u00f8ntsager, frugt, b\u00e6r og krydderurter fra gartneriet. Udvalget f\u00f8lger s\u00e6sonen.",
    "paragraphs": [],
    "source_url": "https://petersgartneri.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://petersgartneri.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://petersgartneri.dk/om/dyrkning",
        "note": "Gartneriet oplyser, at der slet ikke spr\u00f8jtes i dyrkningen. Oplysningen g\u00e6lder egen produktion.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "mindelundgaard",
    "intro": "Familiedrevet g\u00e5rdbutik med egne gr\u00f8ntsager, honning og s\u00e6sonens blomster og planter.",
    "paragraphs": [],
    "source_url": "https://mindelundgaard.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "ravnsminde",
    "intro": "G\u00e5rdbutik med k\u00f8d fra g\u00e5rden samt marmelade, most og andre f\u00f8devarer fra udvalgte producenter.",
    "paragraphs": [],
    "source_url": "https://ravnsminde.com/gaardbutikken/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://ravnsminde.com/gaardbutikken/",
        "note": "G\u00e5rden beskriver kv\u00e6g, f\u00e5r og geder, som afgr\u00e6sser de omkringliggende enge. Medtaget som delvis gr\u00e6sfodring.",
        "checked_at": "2026-11-30"
      }
    }
  },
  {
    "farm_id": "gaardbutik-paa-ajstrupvej",
    "intro": "S\u00e6son\u00e5ben g\u00e5rdbutik med jordb\u00e6r, kartofler, \u00e6rter, k\u00e5l og \u00f8vrig frugt og gr\u00f8nt.",
    "paragraphs": [],
    "source_url": "https://gaardbutik-paa-ajstrupvej.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://gaardbutik-paa-ajstrupvej.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://gaardbutik-paa-ajstrupvej.dk/",
        "note": "Egen dyrkning oplyses spr\u00f8jtefri siden 1982. Butikken k\u00f8ber ogs\u00e5 frugt og gr\u00f8nt hos andre producenter, som oplysningen ikke automatisk g\u00e6lder.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "kirstineborg",
    "intro": "Frugtplantage med g\u00e5rdbutik og frugt fra egen avl. S\u00e6sonen starter typisk sidst i august og varer, til h\u00f8sten er solgt.",
    "paragraphs": [],
    "source_url": "https://kirstineborg.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "storhaven",
    "intro": "G\u00e5rdbutik, caf\u00e9 og bes\u00f8gsg\u00e5rd p\u00e5 L\u00e6s\u00f8 med egen is og lokale delikatesser.",
    "paragraphs": [],
    "source_url": "https://storhaven.dk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": null,
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "gaardbutikken-marielyst",
    "intro": "Gr\u00f8ntsager og b\u00e6r fra egne marker, bl.a. kartofler, jordb\u00e6r, asparges og rabarber. Desuden most, honning og andre lokale specialiteter.",
    "paragraphs": [],
    "source_url": "https://www.visitlolland-falster.dk/turist/planlaeg-din-ferie/gaardbutikken-marielyst-gdk1103128",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": "https://www.visitlolland-falster.dk/turist/planlaeg-din-ferie/gaardbutikken-marielyst-gdk1103128",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://www.visitlolland-falster.dk/turist/planlaeg-din-ferie/gaardbutikken-marielyst-gdk1103128",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "uldum-moelle",
    "intro": "\u00d8kologisk mel, gryn og hele kerner fra den historiske m\u00f8lle. M\u00f8llebutikken er en del af m\u00f8llemuseet.",
    "paragraphs": [],
    "source_url": "https://uldummolle.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://uldummolle.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://uldummolle.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "strandgaardens-frugtplantage",
    "intro": "Frugtplantage i S\u00f8vind med \u00e6bler, \u00e6g fra h\u00f8ns i plantagen og s\u00e6sonens gr\u00f8ntsager. Producenten oplyser, at egne kartofler dyrkes \u00f8kologisk.",
    "paragraphs": [],
    "source_url": "https://www.facebook.com/p/Strandg%C3%A5rdens-Frugtplantage-100075798380485/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.facebook.com/p/Strandg%C3%A5rdens-Frugtplantage-100075798380485/",
        "note": "\u00d8kologien er bekr\u00e6ftet for producentens egne kartofler; ikke n\u00f8dvendigvis hele sortimentet.",
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://www.facebook.com/p/Strandg%C3%A5rdens-Frugtplantage-100075798380485/",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "skovloekke-munkebo",
    "intro": "G\u00e5rdbutik i Dr\u00e6by med kartofler, jordb\u00e6r, \u00e6rter og s\u00e6sonens gr\u00f8ntsager fra Skovl\u00f8kkes egne marker. Afgr\u00f8derne dyrkes uden spr\u00f8jtemidler under v\u00e6ksten. Dette er salgsstedet i Munkebo; Skovl\u00f8kke har ogs\u00e5 butik i Marslev.",
    "paragraphs": [],
    "source_url": "https://goforlocal.dk/find-lokale-foedevarer/gaardbutikken-skovloekke-frilandsgroent",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": "https://skovloekke.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://skovloekke.dk/",
        "note": "Egne gr\u00f8ntsager oplyses uspr\u00f8jtede under v\u00e6kst. Jordb\u00e6r og hvidl\u00f8g beskrives ogs\u00e5 som dyrket uden spr\u00f8jtemidler.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://skovloekke.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "den-lille-mark",
    "intro": "\u00d8kologisk bylandbrug med gr\u00f8ntsager og pluk-selv-blomster. Marken ligger ved siden af Hvileh\u00f8jvej 29; der m\u00e5 ikke parkeres p\u00e5 den private ejendom. Brug kortets placering og producentens bes\u00f8gsvejledning.",
    "paragraphs": [],
    "source_url": "https://www.denlillemark.dk/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.denlillemark.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://www.denlillemark.dk/grntsager",
        "note": "Producenten beskriver sine lokalt dyrkede gr\u00f8ntsager som giftfri. Oplysningen g\u00e6lder egen gr\u00f8ntsagsproduktion.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://www.denlillemark.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "lysemosegaard",
    "intro": "G\u00e5rdbutik med s\u00e6sonens gr\u00f8ntsager, kartofler, jordb\u00e6r og \u00e6g. F\u00f8lg butikkens opslag for dagens udvalg.",
    "paragraphs": [],
    "source_url": "https://www.facebook.com/people/Lysemosegaard-G%C3%A5rdbutik/100057260718188/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": "https://www.facebook.com/people/Lysemosegaard-G%C3%A5rdbutik/100057260718188/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://www.facebook.com/people/Lysemosegaard-G%C3%A5rdbutik/100057260718188/",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "oekomoelleriet-kragegaarden",
    "intro": "\u00d8kologisk g\u00e5rdbutik og m\u00f8lleri ved Havndrup. Her s\u00e6lges bl.a. eget stenmalet mel, gryn, hele kerner, kartofler og gr\u00f8ntsager.",
    "paragraphs": [],
    "source_url": "https://kragegaarden.dk/KONTAKT/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://kragegaarden.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://kragegaarden.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "stokmosegaard",
    "intro": "Lille regenerativt og \u00f8kologisk landbrug med \u00e6gl\u00e6ggende h\u00f8ns, hyldeblomster, gr\u00f8ntsager og geder. Se producentens opslag for aktuelt g\u00e5rdsalg.",
    "paragraphs": [],
    "source_url": "https://www.facebook.com/stokmosegaard/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://www.facebook.com/stokmosegaard/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://www.facebook.com/stokmosegaard/",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "svanholm",
    "intro": "\u00d8kologisk landbrug med gr\u00f8ntsager, k\u00f8d og m\u00e6lk fra egen produktion samt lokale specialiteter. Caf\u00e9 og gr\u00f8ntsagssalg er vinterlukket indtil for\u00e5ret 2027; se hjemmesiden for \u00f8vrige bes\u00f8g og salg.",
    "paragraphs": [],
    "source_url": "https://svanholm.dk/besoeg-os/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://svanholm.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://svanholm.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "knoldbjerggaard",
    "intro": "Regenerativt dyrkede gr\u00f8ntsager fra Tuse N\u00e6s. Der tilbydes gr\u00f8ntsagskasser med levering i s\u00e6sonen og afhentning efter bestilling. Dyrkning uden spr\u00f8jtemidler er ikke det samme som \u00f8kologisk certificering.",
    "paragraphs": [
      "P\u00e5 Tuse N\u00e6s ligger Knoldbjerggaards lille markedshave, hvor s\u00e6sonens gr\u00f8ntsager dyrkes p\u00e5 under en halv hektar. Her arbejdes med minimal jordbearbejdning, kompost og et aktivt mikroliv i jorden.",
      "H\u00f8sten s\u00e6lges lokalt, blandt andet gennem gr\u00f8ntsagskasser med levering i h\u00f8sts\u00e6sonen. Markedshaven er ogs\u00e5 en del af g\u00e5rdens \u00f8vrige aktiviteter, hvor r\u00e5varerne bruges til madoplevelser og ophold p\u00e5 stedet."
    ],
    "source_url": "https://www.knoldbjerggaard.dk/pages/om-os",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": "https://www.knoldbjerggaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": {
        "status": "source-confirmed",
        "source_url": "https://www.knoldbjerggaard.dk/pages/om-os",
        "note": "Markedshavens egne gr\u00f8ntsager oplyses dyrket uden kemi og spr\u00f8jtegifte.",
        "checked_at": "2026-11-30"
      },
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://www.knoldbjerggaard.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "kaeragergaard-grisen",
    "intro": "Butik med svinek\u00f8d, medister, p\u00f8lser og andre k\u00f8dvarer. Salgsstedet er i S\u00f8ndergade i B\u00f8rkop; g\u00e5rdens adresse p\u00e5 M\u00f8rkholtvej er ikke butikkens bes\u00f8gsadresse.",
    "paragraphs": [],
    "source_url": "https://www.facebook.com/photo/?fbid=1134044079374453&set=a.134023119376559",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": "https://www.facebook.com/p/K%C3%A6ragerg%C3%A5rd-Grisen-100083066150967/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "unconfirmed",
        "source_url": "https://www.facebook.com/p/K%C3%A6ragerg%C3%A5rd-Grisen-100083066150967/",
        "note": null,
        "checked_at": "2026-11-02"
      }
    }
  },
  {
    "farm_id": "copenhagen-goat-milk",
    "intro": "G\u00e5rdmejeri og g\u00e5rdbutik med gedem\u00e6lk, gedeoste, yoghurt og is fra egne geder.",
    "paragraphs": [
      "Ved Jystrup p\u00e5 Midtsj\u00e6lland ligger et lille landbrug med danske landracegeder. G\u00e5rdens eget mejeri forarbejder m\u00e6lken til blandt andet franskinspirerede oste og gelato.",
      "Hos Claus kan du ogs\u00e5 k\u00f8be r\u00e5 gedem\u00e6lk til 50 kr. pr. liter. Produkterne s\u00e6lges i g\u00e5rdbutikken og p\u00e5 markeder og finder ogs\u00e5 vej til restauranter og andre butikker."
    ],
    "source_url": "https://www.bondensmarked.dk/stadeholdere/se-stadeholdere/mejeri/copenhagen-goat-milk/",
    "production": {
      "organic": {
        "status": "unconfirmed",
        "source_url": "https://www.bondensmarked.dk/stadeholdere/se-stadeholdere/mejeri/copenhagen-goat-milk/",
        "note": null,
        "checked_at": "2026-11-14"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": null,
        "note": "Gederne lever prim\u00e6rt af gr\u00e6s. Oplysningen g\u00e6lder gedernes fodring og g\u00e5rdens gedem\u00e6lksprodukter.",
        "checked_at": "2026-11-30",
        "source_kind": "user-provided",
        "source_note": "Oplyst af Christian i samtalen; ingen uafh\u00e6ngig webbekr\u00e6ftelse tilf\u00f8jet."
      }
    }
  },
  {
    "farm_id": "unika-by-ny-faurskovgaard",
    "intro": "G\u00e5rdbutik med \u00f8kologisk oksek\u00f8d, spegep\u00f8lser, andre \u00f8kologiske f\u00f8devarer og v\u00e6rtindegaver.",
    "paragraphs": [],
    "source_url": "https://sofari.dk/find-en-gaard/sydjylland/ny-faurskov-aps/",
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://sofari.dk/find-en-gaard/sydjylland/ny-faurskov-aps/",
        "note": null,
        "checked_at": "2026-11-14"
      },
      "spray_free": null,
      "grass_fed": null
    }
  },
  {
    "farm_id": "calendula-gaardbutik",
    "intro": "G\u00e5rdbutik i Sn\u00f8de p\u00e5 Langeland med egne s\u00e6songr\u00f8ntsager og udvalgte f\u00f8devarer fra Langeland og Sydfyn, blandt andet k\u00f8d fra lokale producenter.",
    "paragraphs": [],
    "source_url": "https://www.visitdenmark.dk/danmark/explore/calendula-gaardbutik-i-snoede-gdk1162293",
    "production": {
      "organic": null,
      "spray_free": null,
      "grass_fed": null
    }
  },
  {
    "farm_id": "rixgaarden",
    "intro": "G\u00e5rdbutik ved Gjandrup n\u00e6r Randers med \u00e6g, frugt og gr\u00f8nt. Kontakt butikken for aktuelt udvalg og \u00e5bningstider.",
    "paragraphs": [],
    "source_url": "https://akra.dk/producenter/rixgaarden/",
    "production": {
      "organic": null,
      "spray_free": null,
      "grass_fed": null
    }
  },
  {
    "farm_id": "laden-langaa",
    "intro": "G\u00e5rdbutik p\u00e5 H\u00f8jvangsvej i Lang\u00e5 med surdejsbr\u00f8d og kager samt lokale produkter og h\u00e5ndv\u00e6rk. Se butikkens Facebook-side for det aktuelle udvalg og \u00e5bningstider.",
    "paragraphs": [],
    "source_url": "https://langaa.dk/langaas-nye-gaardbutik-er-et-tilloebsstykke/",
    "production": {
      "organic": null,
      "spray_free": null,
      "grass_fed": null
    }
  },
  {
    "farm_id": "lov-gaardbutik",
    "intro": "G\u00e5rdbutik i Lov ved N\u00e6stved. F\u00f8lg butikken p\u00e5 Facebook for aktuelt udvalg og \u00e5bningstider.",
    "paragraphs": [],
    "source_url": "https://www.krak.dk/lov%2Bg%C3%A5rdbutik%2Bn%C3%A6stved/305067162/firma",
    "production": {
      "organic": null,
      "spray_free": null,
      "grass_fed": null
    }
  },
  {
    "farm_id": "langebjerggaard-eskebjerg",
    "intro": "G\u00e5rdbutik ved Eskebjerg med \u00e6g, kylling, kanink\u00f8d, lammek\u00f8d og r\u00f8gvarer samt uld, strikkevarer, honning, \u00f8l og marmelade. Sp\u00f8rg g\u00e5rden om s\u00e6sonens udvalg.",
    "paragraphs": [],
    "source_url": "https://aabentlandbrug.dk/besoeg-en-gaardbutik/kort/langebjerggaard/",
    "production": {
      "organic": null,
      "spray_free": null,
      "grass_fed": null
    }
  },
  {
    "farm_id": "by-nygaard",
    "intro": "G\u00e5rdbutik n\u00e6r Sk\u00e6lsk\u00f8r med salg af \u00e6g, if\u00f8lge ejerens henvendelse. P\u00e5 stedet er der ogs\u00e5 garnbutik med garn og tilbeh\u00f8r til strik, h\u00e6kling og broderi.",
    "paragraphs": [],
    "source_url": "https://bynygaard.dk/",
    "production": {
      "organic": null,
      "spray_free": null,
      "grass_fed": null
    }
  },
  {
    "farm_id": "vestermark-skovlandbrug",
    "intro": "Skovlandbrug ved Sulsted med vejbod, planteskole og s\u00e6sonens frugt og gr\u00f8nt.",
    "paragraphs": [
      "P\u00e5 Vestermark kombineres frugt- og n\u00f8ddetr\u00e6er med andre afgr\u00f8der i et mangfoldigt skovlandbrug. Vejboden f\u00f8lger \u00e5rets h\u00f8st med blandt andet kartofler, jordb\u00e6r, \u00e6rter, \u00e6bler, gr\u00e6skar, squash, \u00e6g og \u00e6blemost.",
      "I s\u00e6sonen er der ogs\u00e5 pluk-selv-blomster. Planteskolen producerer frugttr\u00e6er og b\u00e6rbuske og s\u00e6lger desuden podede valn\u00f8dde- og kastanjetr\u00e6er med afhentning efter aftale. Stedet arbejder ogs\u00e5 med r\u00e5dgivning om etablering af skovlandbrug."
    ],
    "source_url": "https://skovlandbruget.dk/",
    "production": {
      "organic": null,
      "spray_free": null,
      "grass_fed": null
    }
  },
  {
    "farm_id": "lille-jord",
    "intro": "Online webshop med \u00f8kologisk oksek\u00f8d, grisek\u00f8d, lammek\u00f8d, p\u00f8lser og honning. Bestil direkte p\u00e5 hjemmesiden; se webshoppen for leveringsomr\u00e5de, leveringsdage og fragtvilk\u00e5r.",
    "paragraphs": [],
    "source_url": null,
    "production": {
      "organic": {
        "status": "source-confirmed",
        "source_url": "https://lillejord.dk/",
        "note": null,
        "checked_at": "2026-11-02"
      },
      "spray_free": null,
      "grass_fed": {
        "status": "source-confirmed",
        "source_url": "https://lillejord.dk/products/hakket-oksekod",
        "note": "Producenten oplyser 100 % gr\u00e6sfodret Galloway-oksek\u00f8d. Oplysningen g\u00e6lder oksek\u00f8det; lagerstatus varierer.",
        "checked_at": "2026-11-30"
      }
    }
  }
]$content_seed$::jsonb) as x(farm_id text,intro text,paragraphs text[],production jsonb,source_url text)
on conflict (farm_id) do nothing;
notify pgrst, 'reload schema';
commit;
select count(*) as public_content_rows from public.farm_content where published = true;
