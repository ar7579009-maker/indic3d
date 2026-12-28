-- Licence and detail records read at each source. The date on each row is the date of the copy read.
-- Run after details-and-collections.sql. It fills only listings whose licence is blank or is the
-- same one the earlier Sketchfab button saved,
-- so it is safe to run again. Check anything you rely on at the source.
begin;
update public.assets set
  licence = 'Sketchfab Standard (store closed)',
  licence_url = 'https://sketchfab.com/licenses',
  reuse = 'none',
  licence_checked_on = '2026-12-28',
  attribution = 'No free reuse licence. Get written permission from the creator first.',
  creator = case when creator = '' then 'NeowLite' else creator end,
  animated = coalesce(animated, false)
where slug = 'ancient-hindu-temple' and source_url = 'https://sketchfab.com/3d-models/ancient-hindu-temple-45fa803f2a10428183179c860c330a8a'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'Not stated on the source page',
  licence_url = '',
  reuse = 'unknown',
  licence_checked_on = '2026-12-28',
  creator = case when creator = '' then 'Chandan Kumar' else creator end,
  formats = case when formats in ('See source') then 'ZIP' else formats end,
  attribution = 'The page states no licence. Ask the author before using it.'
where slug = 'ancient-indian-patterns-freebie-preview-pack' and source_url = 'https://design.tutsplus.com/articles/freebie-ancient-indian-patterns-premium-pack-preview--cg-6799'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CGTrader Royalty Free License',
  licence_url = 'https://www.cgtrader.com/pages/terms-and-conditions',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'The licence states no credit requirement. Use it inside your own work; don''t pass on the model file by itself.',
  creator = case when creator = '' then 'karanmeghani62' else creator end,
  formats = case when formats in ('See source') then 'BLEND, OBJ' else formats end,
  file_size = case when file_size = '' then '15.7 MB' else file_size end
where slug = 'auto-rickshaw-indian' and source_url = 'https://cgtrader.com/3d-models/vehicle/other/auto-rickshaw-indian'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY-NC 4.0',
  licence_url = 'https://creativecommons.org/licenses/by-nc/4.0/',
  reuse = 'noncommercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Banbhore - Sindh, Pakistan" by MaritimEA, CC BY-NC 4.0, https://sketchfab.com/3d-models/banbhore-sindh-pakistan-e634eaaba2dc44a7921552f8ef65d7fc. Say if you made changes. Non-commercial use only.',
  creator = case when creator = '' then 'MaritimEA' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'banbhore-sindh' and source_url = 'https://sketchfab.com/3d-models/banbhore-sindh-pakistan-e634eaaba2dc44a7921552f8ef65d7fc'
  and licence in ('See source', 'CC Attribution-NonCommercial') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Bangles" by rithik7016, CC BY 4.0, https://sketchfab.com/3d-models/bangles-bdc98ca8e7124141b1fc2c9bf6b8e3e1. Say if you made changes.',
  creator = case when creator = '' then 'rithik7016' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'bangles' and source_url = 'https://sketchfab.com/3d-models/bangles-bdc98ca8e7124141b1fc2c9bf6b8e3e1'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC0 1.0 Public Domain',
  licence_url = 'https://creativecommons.org/publicdomain/zero/1.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-10-30',
  attribution = 'No credit required. Naming the creator is still good practice.',
  creator = case when creator = '' then 'Virtual Museums of Małopolska' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'banjara-costume' and source_url = 'https://www.sketchfab.com/3d-models/banjara-costume-322d63ba27ec43d3a76eca3e3662aee8'
  and licence in ('See source', 'CC0 Public Domain') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'Sketchfab Standard (store closed)',
  licence_url = 'https://sketchfab.com/licenses',
  reuse = 'none',
  licence_checked_on = '2026-12-28',
  attribution = 'No free reuse licence. Get written permission from the creator first.',
  creator = case when creator = '' then 'Dmytro Dokunov' else creator end,
  animated = coalesce(animated, false)
where slug = 'banyan-tree-saligao-goa' and source_url = 'https://sketchfab.com/3d-models/banyan-tree-goa-c2c6d55237284c098fe6aa8504795cb5'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CGTrader Royalty Free License',
  licence_url = 'https://www.cgtrader.com/pages/terms-and-conditions',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'The licence states no credit requirement. Use it inside your own work; don''t pass on the model file by itself.',
  creator = case when creator = '' then 'Shahjahan' else creator end,
  formats = case when formats in ('See source','MAX, FBX') then 'MAX, OBJ, FBX, BLEND, PNG' else formats end,
  file_size = case when file_size = '' then '7.62 MB (BLEND) to 47.1 MB (MAX)' else file_size end,
  rigged = coalesce(rigged, true),
  animated = coalesce(animated, true)
where slug = 'bengal-tiger' and source_url = 'https://www.cgtrader.com/3d-models/animal/mammal/bengal-tiger-3d-model'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC0 1.0 Public Domain',
  licence_url = 'https://creativecommons.org/publicdomain/zero/1.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-11-29',
  attribution = 'No credit required. Naming the creator is still good practice.',
  creator = case when creator = '' then 'Cleveland Museum of Art' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'bodhisattva-of-compassion-lokeshvara' and source_url = 'https://sketchfab.com/3d-models/1991155-bodhisattva-of-compassion-dabfefc53af64e1d8e59b093a36e15aa'
  and licence in ('See source', 'CC0 Public Domain') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CGTrader Royalty Free License (no AI)',
  licence_url = 'https://www.cgtrader.com/pages/terms-and-conditions',
  reuse = 'commercial',
  licence_checked_on = '2026-12-10',
  attribution = 'The licence states no credit requirement. Use it inside your own work; don''t pass on the model file by itself.',
  creator = case when creator = '' then 'ustaddigital' else creator end,
  formats = case when formats in ('See source') then 'BLEND, OBJ, FBX, glTF, STL, DAE' else formats end,
  file_size = case when file_size = '' then '3.19 MB (FBX) to 27.7 MB (BLEND)' else file_size end
where slug = 'chingchi-motorcycle-rickshaw' and source_url = 'https://www.cgtrader.com/free-3d-models/vehicle/motorcycle/chingchi-traditional-motorcycle-rickshaw'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY-NC-SA 4.0',
  licence_url = 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  reuse = 'noncommercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Chunakhola : Mosque City of Bagerhat" by Fovea, CC BY-NC-SA 4.0, https://sketchfab.com/3d-models/chunakhola-mosque-city-of-bagerhat-e9726960777c4725a869fd44d260c3c8. Say if you made changes. Non-commercial use only. Share changes under the same licence.',
  creator = case when creator = '' then 'Fovea' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'chunakhola-mosque-bagerhat' and source_url = 'https://sketchfab.com/3d-models/chunakhola-mosque-city-of-bagerhat-e9726960777c4725a869fd44d260c3c8'
  and licence in ('See source', 'CC Attribution-NonCommercial-ShareAlike') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CGTrader Royalty Free License (no AI)',
  licence_url = 'https://www.cgtrader.com/pages/terms-and-conditions',
  reuse = 'commercial',
  licence_checked_on = '2026-12-22',
  attribution = 'The licence states no credit requirement. Use it inside your own work; don''t pass on the model file by itself.',
  creator = case when creator = '' then 'mashnoon-kibria0011' else creator end,
  formats = case when formats in ('See source') then 'MA, OBJ, FBX, PNG' else formats end,
  file_size = case when file_size = '' then '9.47 MB (FBX), textures 221 MB' else file_size end,
  texture_res = case when texture_res = '' then '4K' else texture_res end,
  units = case when units = '' then 'Real-world scale, unit not stated' else units end
where slug = 'cng-auto-rickshaw' and source_url = 'https://www.cgtrader.com/3d-models/vehicle/other/cng-auto-rickshaw-texture-and'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'Sketchfab Standard (store closed)',
  licence_url = 'https://sketchfab.com/licenses',
  reuse = 'none',
  licence_checked_on = '2026-12-28',
  attribution = 'No free reuse licence. Get written permission from the creator first.',
  creator = case when creator = '' then 'LibanCiel' else creator end,
  animated = coalesce(animated, false)
where slug = 'daulatabad-fort-maharashtra' and source_url = 'https://www.sketchfab.com/3d-models/daulatabad-fort-maharashtra-india-496e6f7d00e04d4587a8c3dc768cef40'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "De Pukhu, Nepal" by Block by Block, CC BY 4.0, https://sketchfab.com/3d-models/de-pukhu-nepal-781a83db92bb49af9b6f9adb52859645. Say if you made changes.',
  creator = case when creator = '' then 'Block by Block' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'de-pukhu-nepal' and source_url = 'https://sketchfab.com/3d-models/de-pukhu-nepal-781a83db92bb49af9b6f9adb52859645'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CGTrader Royalty Free License',
  licence_url = 'https://www.cgtrader.com/pages/terms-and-conditions',
  texture_res = case when texture_res = '' then '8K' else texture_res end
where slug = 'derawar-fort-unreal-engine-5' and source_url = 'https://www.cgtrader.com/3d-models/exterior/historic-exterior/derawar-fort-unreal-engine-5'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY-NC-ND 4.0',
  licence_url = 'https://creativecommons.org/licenses/by-nc-nd/4.0/',
  reuse = 'noncommercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Ehgan Ziyaaraiyy, Raa Atoll, Maldives" by Maritime Asia Heritage Survey, CC BY-NC-ND 4.0, https://sketchfab.com/3d-models/ehgan-ziyaaraiyy-raa-atoll-maldives-c4a8d7bddf0a464f811e9da0e0dd788e. Say if you made changes. Non-commercial use only. Don''t share modified versions.',
  creator = case when creator = '' then 'Maritime Asia Heritage Survey' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'ehgan-ziyaaraiyy-shrine-and-step-well' and source_url = 'https://sketchfab.com/3d-models/ehgan-ziyaaraiyy-raa-atoll-maldives-c4a8d7bddf0a464f811e9da0e0dd788e'
  and licence in ('See source', 'CC Attribution-NonCommercial-NoDerivs') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-10-12',
  attribution = 'Credit required: "Ellora Caves | India" by Graphic solutions, CC BY 4.0, https://sketchfab.com/3d-models/ellora-caves-india-1a5ec1e212f9451e80dc051e97164d17. Say if you made changes.',
  creator = case when creator = '' then 'Graphic solutions' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'ellora-caves-india' and source_url = 'https://sketchfab.com/3d-models/ellora-caves-india-1a5ec1e212f9451e80dc051e97164d17'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "2022-07-18 Fig tree at Ganesha temple" by Felix E. Klee, CC BY 4.0, https://sketchfab.com/3d-models/2022-07-18-fig-tree-at-ganesha-temple-c4643970117146ee99541ec561aa44e3. Say if you made changes.',
  creator = case when creator = '' then 'Felix E. Klee' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'fig-tree-at-ganesha-temple' and source_url = 'https://sketchfab.com/3d-models/2022-07-18-fig-tree-at-ganesha-temple-c4643970117146ee99541ec561aa44e3'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-25',
  creator = case when creator = '' then 'Digital Imaging Unit, University of Edinburgh' else creator end,
  attribution = 'Credit required: Digital Imaging Unit, University of Edinburgh, CC BY 4.0, https://open.ed.ac.uk/3d-gandharan-sculptures/. Say if you made changes.'
where slug = 'gandharan-sculptures-3-scans' and source_url = 'https://open.ed.ac.uk/3d-gandharan-sculptures/'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  creator = case when creator = '' then 'Aviral Agarwal, Dominique Rissolo, Falko Kuester, CHEI' else creator end,
  formats = case when formats in ('See source') then 'Terrestrial photogrammetry data' else formats end,
  file_size = case when file_size = '' then '16.1 GB' else file_size end,
  attribution = 'Credit required: Aviral Agarwal, Dominique Rissolo, Falko Kuester, Cultural Heritage Engineering Initiative (CHEI) 2026, "Gandharan Sculptures, Chandigarh Museum - Photogrammetry - Terrestrial", Open Heritage 3D, https://doi.org/10.34946/D6XG68.'
where slug = 'gandharan-sculptures-chandigarh-museum' and source_url = 'https://openheritage3d.org/project.php?id=D6XG68'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Head of Buddha" by danielpett, CC BY 4.0, https://www.sketchfab.com/3d-models/head-of-buddha-614ff70457e04ed59a077e2bf50b82e4. Say if you made changes.',
  creator = case when creator = '' then 'danielpett' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'head-of-the-buddha-gandhara' and source_url = 'https://www.sketchfab.com/3d-models/head-of-buddha-614ff70457e04ed59a077e2bf50b82e4'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-10-07',
  attribution = 'Credit required: "Elephant" by SDPM Esare, CC BY 4.0, https://sketchfab.com/3d-models/elephant-e0755e38063b4de0b152be78c6da99b5. Say if you made changes.',
  creator = case when creator = '' then 'SDPM Esare' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'indian-elephant-high-poly' and source_url = 'https://sketchfab.com/3d-models/elephant-e0755e38063b4de0b152be78c6da99b5'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Indian Dao" by rayphoenix10, CC BY 4.0, https://sketchfab.com/3d-models/indian-dao-e3a4f194f5e3402db7152c12f5cd012a. Say if you made changes.',
  creator = case when creator = '' then 'rayphoenix10' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'indian-inspired-dao' and source_url = 'https://sketchfab.com/3d-models/indian-dao-e3a4f194f5e3402db7152c12f5cd012a'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Indian Mask" by smearballs, CC BY 4.0, https://sketchfab.com/3d-models/indian-mask-3b7afab780294b4a9df23187d10a5463. Say if you made changes.',
  creator = case when creator = '' then 'smearballs' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'indian-mask-bought-in-goa' and source_url = 'https://sketchfab.com/3d-models/indian-mask-3b7afab780294b4a9df23187d10a5463'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CGTrader Royalty Free License',
  licence_url = 'https://www.cgtrader.com/pages/terms-and-conditions',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'The licence states no credit requirement. Use it inside your own work; don''t pass on the model file by itself.',
  creator = case when creator = '' then 'Mixall' else creator end,
  formats = case when formats in ('See source') then 'OBJ, FBX, BLEND, glTF, MAX, 3DS, C4D, MA, DAE, LWO, UASSET, Unity package' else formats end,
  file_size = case when file_size = '' then '86.3 MB (OBJ) to 1.2 GB (UASSET)' else file_size end,
  texture_res = case when texture_res = '' then 'Up to 4096 × 4096' else texture_res end
where slug = 'indian-street-modular-city' and source_url = 'https://www.cgtrader.com/3d-models/exterior/cityscape/indian-street-modular-city'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CGTrader Royalty Free License',
  licence_url = 'https://www.cgtrader.com/pages/terms-and-conditions',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'The licence states no credit requirement. Use it inside your own work; don''t pass on the model file by itself.',
  creator = case when creator = '' then 'AbhaySinghchawari' else creator end,
  formats = case when formats in ('See source') then 'BLEND, OBJ, FBX, PNG' else formats end,
  file_size = case when file_size = '' then 'BLEND 117 MB' else file_size end,
  rigged = coalesce(rigged, false),
  animated = coalesce(animated, false)
where slug = 'indian-temples-collection' and source_url = 'https://cgtrader.com/3d-model-collections/indian-temples'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CGTrader Royalty Free License (no AI)',
  licence_url = 'https://www.cgtrader.com/pages/terms-and-conditions',
  reuse = 'commercial',
  licence_checked_on = '2026-10-14',
  attribution = 'The licence states no credit requirement. Use it inside your own work; don''t pass on the model file by itself.',
  creator = case when creator = '' then 'hussainmew843' else creator end,
  formats = case when formats in ('See source') then 'OBJ, FBX, BLEND, glTF' else formats end,
  file_size = case when file_size = '' then '2.75 MB (FBX) to 6.95 MB (BLEND)' else file_size end
where slug = 'indian-village-environment-low-poly' and source_url = 'https://www.cgtrader.com/3d-models/exterior/landscape/indian-village-environment-game-ready-low-poly-3d-model-e6bde113-bf15-4691-b5a4-b396719932f9'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'TurboSquid Standard License',
  licence_url = 'https://www.turbosquid.com/licensing',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'The licence states no credit requirement. Use it inside your own work; don''t share the model files.',
  creator = case when creator = '' then 'Vinus jain 0113' else creator end,
  formats = case when formats in ('See source') then 'BLEND, FBX, OBJ' else formats end,
  rigged = coalesce(rigged, true)
where slug = 'indian-women-character-sari' and source_url = 'https://www.turbosquid.com/3d-models/indian-women-character-model-1594661'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY-NC-ND 4.0',
  licence_url = 'https://creativecommons.org/licenses/by-nc-nd/4.0/',
  reuse = 'noncommercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Inscription 1 from Landhoo, Maldives" by Maritime Asia Heritage Survey, CC BY-NC-ND 4.0, https://www.sketchfab.com/3d-models/inscription-1-from-landhoo-maldives-ea6c56ddf41c4320a5c76961bb2958ff. Say if you made changes. Non-commercial use only. Don''t share modified versions.',
  creator = case when creator = '' then 'Maritime Asia Heritage Survey' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'inscription-1-from-landhoo' and source_url = 'https://www.sketchfab.com/3d-models/inscription-1-from-landhoo-maldives-ea6c56ddf41c4320a5c76961bb2958ff'
  and licence in ('See source', 'CC Attribution-NonCommercial-NoDerivs') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY-NC-ND 4.0',
  licence_url = 'https://creativecommons.org/licenses/by-nc-nd/4.0/',
  reuse = 'noncommercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Koagannu Cemetery, Hulhumeedhoo" by Maritime Asia Heritage Survey, CC BY-NC-ND 4.0, https://sketchfab.com/3d-models/koagannu-cemetery-hulhumeedhoo-6ef9879a73c74c45b7ef5c2238db255a. Say if you made changes. Non-commercial use only. Don''t share modified versions.',
  creator = case when creator = '' then 'Maritime Asia Heritage Survey' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'koagannu-cemetery-hulhumeedhoo' and source_url = 'https://sketchfab.com/3d-models/koagannu-cemetery-hulhumeedhoo-6ef9879a73c74c45b7ef5c2238db255a'
  and licence in ('See source', 'CC Attribution-NonCommercial-NoDerivs') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Lalbagh Fort Mosque" by talatmahmud, CC BY 4.0, https://sketchfab.com/3d-models/lalbagh-fort-mosque-fe0cefe46cb940c580ff2cba0f20aa77. Say if you made changes.',
  creator = case when creator = '' then 'talatmahmud' else creator end,
  animated = coalesce(animated, true),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'lalbagh-fort-mosque-dhaka' and source_url = 'https://sketchfab.com/3d-models/lalbagh-fort-mosque-fe0cefe46cb940c580ff2cba0f20aa77'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "lotus temple-3DView" by Er.B.Nijithkumar, CC BY 4.0, https://sketchfab.com/3d-models/lotus-temple-3dview-c301dd7709064ffa9c2730a622b93186. Say if you made changes.',
  creator = case when creator = '' then 'Er.B.Nijithkumar' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'lotus-temple-white-lotus-temple-model' and source_url = 'https://sketchfab.com/3d-models/lotus-temple-3dview-c301dd7709064ffa9c2730a622b93186'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CGTrader Royalty Free License (no AI)',
  licence_url = 'https://www.cgtrader.com/pages/terms-and-conditions',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'The licence states no credit requirement. Use it inside your own work; don''t pass on the model file by itself.',
  creator = case when creator = '' then 'setech23' else creator end,
  formats = case when formats in ('See source') then 'FBX, PNG, MAT' else formats end,
  file_size = case when file_size = '' then 'FBX 57.8 MB' else file_size end,
  rigged = coalesce(rigged, false),
  animated = coalesce(animated, false)
where slug = 'low-poly-indian-vendor-stall' and source_url = 'https://www.cgtrader.com/free-3d-models/food/miscellaneous/indian-food-ventor'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-10-13',
  attribution = 'Credit required: "Mango Tree" by stealth86, CC BY 4.0, https://sketchfab.com/3d-models/mango-tree-4b186052228d43d8b3fbb63213677de8. Say if you made changes.',
  creator = case when creator = '' then 'stealth86' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'mango-tree' and source_url = 'https://sketchfab.com/3d-models/mango-tree-4b186052228d43d8b3fbb63213677de8'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC0 1.0 Public Domain',
  licence_url = 'https://creativecommons.org/publicdomain/zero/1.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'No credit required. Naming the creator is still good practice.',
  creator = case when creator = '' then 'Cleveland Museum of Art' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'miniature-votive-stupa' and source_url = 'https://sketchfab.com/3d-models/1982132-miniature-votive-stupa-6ca1b0e974fb45deb964ba10c240d67b'
  and licence in ('See source', 'CC0 Public Domain') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC0 1.0 Public Domain',
  licence_url = 'https://creativecommons.org/publicdomain/zero/1.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-11-29',
  attribution = 'No credit required. Naming the creator is still good practice.',
  creator = case when creator = '' then 'Cleveland Museum of Art' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'nataraja-shiva-as-the-lord-of-dance' and source_url = 'https://sketchfab.com/3d-models/1930331-nataraja-shiva-as-the-lord-of-dance-6862a3c673d4434a8dc39ced2a5b5720'
  and licence in ('See source', 'CC0 Public Domain') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Nine Dome Mosque - Mosque City of Bagerhat" by Vasilis Haroupas, CC BY 4.0, https://sketchfab.com/3d-models/nine-dome-mosque-mosque-city-of-bagerhat-d28f84d723d64826a491e451afb6b886. Say if you made changes.',
  creator = case when creator = '' then 'Vasilis Haroupas' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'nine-dome-mosque-bagerhat' and source_url = 'https://sketchfab.com/3d-models/nine-dome-mosque-mosque-city-of-bagerhat-d28f84d723d64826a491e451afb6b886'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CGTrader Royalty Free License',
  licence_url = 'https://www.cgtrader.com/pages/terms-and-conditions',
  reuse = 'commercial',
  licence_checked_on = '2026-10-03',
  attribution = 'The licence states no credit requirement. Use it inside your own work; don''t pass on the model file by itself.',
  creator = case when creator = '' then 'fcs-store-23' else creator end,
  formats = case when formats in ('See source') then 'BLEND, FBX, OBJ, MA, MAX, C4D' else formats end,
  file_size = case when file_size = '' then 'FBX 33.1 MB to OBJ 138 MB, textures 63.1 MB' else file_size end,
  texture_res = case when texture_res = '' then 'Mostly 4K, some 2K' else texture_res end,
  units = case when units = '' then 'Real-world scale, unit not stated' else units end
where slug = 'red-fort-of-delhi' and source_url = 'https://www.cgtrader.com/3d-models/exterior/landmark/red-fort-of-delhi-india'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'No reuse licence',
  licence_url = '',
  reuse = 'none',
  licence_checked_on = '2026-12-28',
  attribution = 'No reuse licence. Get written permission from the creator first.',
  creator = case when creator = '' then 'Anirban Basak' else creator end,
  animated = coalesce(animated, false)
where slug = 'shey-palace-mudhouse-ladakh' and source_url = 'https://sketchfab.com/3d-models/shey-palace-mudhouse-ladakh-india-cc8bd192c2f74efd85e31ef74554413b'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC0 1.0 Public Domain',
  licence_url = 'https://creativecommons.org/publicdomain/zero/1.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-12-28',
  attribution = 'No credit required. Naming the creator is still good practice.',
  creator = case when creator = '' then 'Minneapolis Institute of Art' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'shiva-late-10th-century' and source_url = 'https://sketchfab.com/3d-models/shiva-late-10th-c-ce-010fea0fb44442bc8d0c6888b9d03f18'
  and licence in ('See source', 'CC0 Public Domain') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC0 1.0 Public Domain',
  licence_url = 'https://creativecommons.org/publicdomain/zero/1.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-10-28',
  attribution = 'No credit required. Naming the creator is still good practice.',
  creator = case when creator = '' then 'Minneapolis Institute of Art' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'shiva-nataraja-lord-of-the-dance' and source_url = 'https://sketchfab.com/3d-models/shiva-nataraja-lord-of-the-dance-227d1524875042ce90176129ba98de6c'
  and licence in ('See source', 'CC0 Public Domain') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC0 1.0 Public Domain',
  licence_url = 'https://creativecommons.org/publicdomain/zero/1.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-11-29',
  attribution = 'No credit required. Naming the creator is still good practice.',
  creator = case when creator = '' then 'Minneapolis Institute of Art' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'somaskanda-14th-or-15th-century' and source_url = 'https://sketchfab.com/3d-models/somaskanda-14th-or-15th-c-ce-c4377b0209764be4a3baa10969d6cd01'
  and licence in ('See source', 'CC0 Public Domain') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY 4.0',
  licence_url = 'https://creativecommons.org/licenses/by/4.0/',
  reuse = 'commercial',
  licence_checked_on = '2026-10-06',
  attribution = 'Credit required: "South Indian Temple - Modular Kit" by rSquare, CC BY 4.0, https://www.sketchfab.com/3d-models/south-indian-temple-modular-kit-25f0176668004faa98ec351e04e58920. Say if you made changes.',
  creator = case when creator = '' then 'rSquare' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'south-indian-temple-modular-kit' and source_url = 'https://www.sketchfab.com/3d-models/south-indian-temple-modular-kit-25f0176668004faa98ec351e04e58920'
  and licence in ('See source', 'CC Attribution') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'No reuse licence',
  licence_url = '',
  reuse = 'none',
  licence_checked_on = '2026-12-28',
  attribution = 'No reuse licence. Get written permission from the creator first.',
  creator = case when creator = '' then 'Brad Erickson' else creator end,
  animated = coalesce(animated, false)
where slug = 'temple-at-swayambhunath' and source_url = 'https://sketchfab.com/3d-models/temple-at-swayambhunath-ad0c99960e7745708e7a9c1ef5c3b7ad'
  and licence in ('See source') and licence_checked_on is null and reuse = 'unknown';
update public.assets set
  licence = 'CC BY-NC 4.0',
  licence_url = 'https://creativecommons.org/licenses/by-nc/4.0/',
  reuse = 'noncommercial',
  licence_checked_on = '2026-12-28',
  attribution = 'Credit required: "Vishnu" by Newfields, CC BY-NC 4.0, https://sketchfab.com/3d-models/vishnu-6bd8a3d2bd944dc983baf20874985d3a. Say if you made changes. Non-commercial use only.',
  creator = case when creator = '' then 'Newfields' else creator end,
  animated = coalesce(animated, false),
  formats = case when formats in ('See source') then 'glTF, USDZ (Sketchfab download)' else formats end
where slug = 'vishnu-1100s' and source_url = 'https://sketchfab.com/3d-models/vishnu-6bd8a3d2bd944dc983baf20874985d3a'
  and licence in ('See source', 'CC Attribution-NonCommercial') and licence_checked_on is null and reuse = 'unknown';

-- Starter collections. Items are added only when a collection is first created.
with c as (
  insert into public.collections (slug, title, description, published, position)
  values ('museum-sculpture', 'Museum sculpture', 'Sacred sculpture captured from museum collections, mostly CC0 or CC BY.', true, 10)
  on conflict (slug) do nothing returning id)
insert into public.collection_items (collection_id, asset_id, position)
select c.id, a.id, u.n::int from c, unnest(array['shiva-late-10th-century','nataraja-shiva-as-the-lord-of-dance','shiva-nataraja-lord-of-the-dance','somaskanda-14th-or-15th-century','bodhisattva-of-compassion-lokeshvara','miniature-votive-stupa','head-of-the-buddha-gandhara','gandharan-sculptures-3-scans','gandharan-sculptures-chandigarh-museum','vishnu-1100s']) with ordinality u(slug, n)
join public.assets a on a.slug = u.slug
where a.reuse in ('commercial','noncommercial') and a.licence_checked_on is not null;
with c as (
  insert into public.collections (slug, title, description, published, position)
  values ('temples-caves-and-forts', 'Temples, caves and forts', 'Architecture for establishing shots and sets.', true, 20)
  on conflict (slug) do nothing returning id)
insert into public.collection_items (collection_id, asset_id, position)
select c.id, a.id, u.n::int from c, unnest(array['ellora-caves-india','south-indian-temple-modular-kit','indian-temples-collection','red-fort-of-delhi']) with ordinality u(slug, n)
join public.assets a on a.slug = u.slug
where a.reuse in ('commercial','noncommercial') and a.licence_checked_on is not null;
with c as (
  insert into public.collections (slug, title, description, published, position)
  values ('mosques-of-bengal', 'Mosques of Bengal', 'Brick mosques of Bagerhat and Dhaka. One is non-commercial only.', true, 30)
  on conflict (slug) do nothing returning id)
insert into public.collection_items (collection_id, asset_id, position)
select c.id, a.id, u.n::int from c, unnest(array['nine-dome-mosque-bagerhat','chunakhola-mosque-bagerhat','lalbagh-fort-mosque-dhaka']) with ordinality u(slug, n)
join public.assets a on a.slug = u.slug
where a.reuse in ('commercial','noncommercial') and a.licence_checked_on is not null;
with c as (
  insert into public.collections (slug, title, description, published, position)
  values ('street-and-village', 'Street and village', 'Houses, stalls and rickshaws for everyday scenes.', true, 40)
  on conflict (slug) do nothing returning id)
insert into public.collection_items (collection_id, asset_id, position)
select c.id, a.id, u.n::int from c, unnest(array['indian-street-modular-city','indian-village-environment-low-poly','low-poly-indian-vendor-stall','auto-rickshaw-indian','cng-auto-rickshaw','chingchi-motorcycle-rickshaw']) with ordinality u(slug, n)
join public.assets a on a.slug = u.slug
where a.reuse in ('commercial','noncommercial') and a.licence_checked_on is not null;
with c as (
  insert into public.collections (slug, title, description, published, position)
  values ('craft-and-dress', 'Craft and dress', 'Things people make and wear.', true, 50)
  on conflict (slug) do nothing returning id)
insert into public.collection_items (collection_id, asset_id, position)
select c.id, a.id, u.n::int from c, unnest(array['banjara-costume','bangles','indian-mask-bought-in-goa','indian-women-character-sari']) with ordinality u(slug, n)
join public.assets a on a.slug = u.slug
where a.reuse in ('commercial','noncommercial') and a.licence_checked_on is not null;
with c as (
  insert into public.collections (slug, title, description, published, position)
  values ('trees-and-animals', 'Trees and animals', 'Nature assets for exteriors.', true, 60)
  on conflict (slug) do nothing returning id)
insert into public.collection_items (collection_id, asset_id, position)
select c.id, a.id, u.n::int from c, unnest(array['mango-tree','fig-tree-at-ganesha-temple','indian-elephant-high-poly','bengal-tiger']) with ordinality u(slug, n)
join public.assets a on a.slug = u.slug
where a.reuse in ('commercial','noncommercial') and a.licence_checked_on is not null;
commit;
