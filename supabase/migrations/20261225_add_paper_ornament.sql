-- Migrasi: tambah ornamen kertas pesan ('paper') untuk ditempel di papan mading
-- Aman dijalankan ulang (idempotent).

alter table public.ornaments
  drop constraint if exists ornaments_ornament_type_check;

alter table public.ornaments
  add constraint ornaments_ornament_type_check
  check (
    ornament_type in (
      'bauble',
      'star',
      'candy',
      'bell',
      'gift',
      'snowman',
      'carrot',
      'reindeer',
      'penguin',
      'corgi',
      'paper'
    )
  );
