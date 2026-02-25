/* ---------- BASE TABLES ---------- */
create table profiles (
   username     varchar(50),
   region       varchar(50) not null,
   pronouns     varchar(50),
   display_name varchar(80),
   primary key ( username )
);

create table category (
   name      varchar(100),
   icon      varchar(255) not null,
   colour    varchar(30) not null,
   age_range number not null,
   primary key ( name ),
   unique ( icon,
            colour )
);

/* ---------- GROUPS (DECOMPOSED) ---------- */
create table groups_r2 (
   member_count number,
   popularity   varchar(30),
   primary key ( member_count )
);

create table groups_r1 (
   name             varchar(100),
   member_count     number,
   privacy_setting  varchar(30),
   creation_date    number,
   profile_username varchar(50),
   category_name    varchar(100),
   primary key ( name ),
   foreign key ( profile_username )
      references profiles ( username ),
   foreign key ( category_name )
      references category ( name ),
   foreign key ( member_count )
      references groups_r2 ( member_count )
);

/* ---------- POSTS ---------- */
create table posts (
   id               number,
   caption          varchar(1000),
   hashtag          varchar(255),
   location         varchar(255),
   profile_username varchar(50) not null,
   primary key ( id ),
   foreign key ( profile_username )
      references profiles ( username )
);

/* ---------- REPORTS (DECOMPOSED) ---------- */
create table report_r2 (
   incident_date number,
   status        varchar(30),
   priority      varchar(30),
   primary key ( incident_date,
                 status )
);

create table report_r1 (
   report_id        number,
   status           varchar(30),
   topic            varchar(255),
   incident_date    number,
   profile_username varchar(50),
   primary key ( report_id ),
   foreign key ( profile_username )
      references profiles ( username ),
      foreign key ( incident_date,
                    status )
         references report_r2 ( incident_date,
                                status )
);

/* ---------- SONGS (DECOMPOSED) ---------- */
create table songs_r2 (
   mood  varchar(30),
   genre varchar(50),
   primary key ( mood )
);

create table songs_r1 (
   artist varchar(200),
   title  varchar(200),
   mood   varchar(30),
   bpm    number,
   primary key ( artist,
                 title ),
   foreign key ( mood )
      references songs_r2 ( mood )
);

/* ---------- VIDEOS ---------- */
create table videos (
   post_id     number,
   fps         number not null,
   quality     number not null,
   length      number not null,
   song_artist varchar(200),
   song_title  varchar(200),
   primary key ( post_id ),
   foreign key ( post_id )
      references posts ( id ),
      foreign key ( song_artist,
                    song_title )
         references songs_r1 ( artist,
                               title )
);

/* ---------- PHOTOS (DECOMPOSED) ---------- */
create table photos_r2 (
   format_type varchar(30),
   dimensions  varchar(30),
   file_size   number,
   primary key ( format_type,
                 dimensions )
);

create table photos_r1 (
   post_id     number,
   format_type varchar(30),
   dimensions  varchar(30),
   primary key ( post_id ),
   foreign key ( post_id )
      references posts ( id ),
      foreign key ( format_type,
                    dimensions )
         references photos_r2 ( format_type,
                                dimensions )
);

/* ---------- GROUP EVENTS ---------- */
create table group_events (
   group_name     varchar(100) not null,
   event_title    varchar(200) not null,
   event_date     number not null,
   start_time     number not null,
   end_time       number not null,
   event_location varchar(255) not null,
   primary key ( group_name,
                 event_title ),
   unique ( event_date,
            start_time,
            end_time,
            event_location ),
   foreign key ( group_name )
      references groups_r1 ( name )
);

/* ---------- FOLLOWS ---------- */
create table follows (
   followed_username varchar(50) not null,
   follow_username   varchar(50) not null,
   primary key ( followed_username,
                 follow_username ),
   foreign key ( followed_username )
      references profiles ( username ),
   foreign key ( follow_username )
      references profiles ( username )
);