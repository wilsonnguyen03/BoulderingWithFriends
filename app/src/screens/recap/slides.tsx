import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Hold } from '@/components/hold';
import { HoldField } from '@/components/hold-field';
import { months } from '@/data/period';
import type { Recap } from '@/data/recap';
import type { Climb, Person } from '@/data/types';
import { fonts, holdColors, type HoldColorId } from '@/theme';
import { Pop } from './pop';
import { ShareCard } from './share-card';

export type SlideProps = {
  recap: Recap;
  person: Person;
  width: number;
  height: number;
  ink: string;
};
export type Slide = {
  id: string;
  background: HoldColorId;
  /** What a screen reader hears. */
  summary: string;
  render: (props: SlideProps) => ReactNode;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The story, in order. Slides with nothing to say are left out. */
export function slidesFor(recap: Recap, person: Person): Slide[] {
  const { climbs, days, busiest, falls, attempts, flashes, topColor, toughest, places } = recap;
  const slides: (Slide | false | undefined)[] = [
    {
      id: 'intro',
      background: 'orange',
      summary: `${person.name}, your ${recap.year} on the wall.`,
      render: (props) => <Intro {...props} />,
    },
    {
      id: 'total',
      background: 'black',
      summary: `${plural(climbs.length, 'climb')} over ${plural(days, 'day')}.`,
      render: (props) => <Total {...props} />,
    },
    {
      id: 'month',
      background: 'white',
      summary: `${months[busiest]} was your month, with ${plural(recap.months[busiest].length, 'climb')}.`,
      render: (props) => <Months {...props} />,
    },
    falls > 0 && {
      id: 'falls',
      background: 'red',
      summary: `${plural(attempts, 'try', 'tries')}, and ${plural(falls, 'fall')}.`,
      render: (props) => <Falls {...props} />,
    },
    flashes.length > 0 && {
      id: 'flashes',
      background: 'yellow',
      summary: plural(flashes.length, 'flash', 'flashes'),
      render: (props) => <Flashes {...props} />,
    },
    topColor && {
      id: 'colour',
      background: topColor.id,
      summary: `${holdColors[topColor.id].name} was your colour, with ${plural(topColor.count, 'climb')}.`,
      render: (props) => <Colour {...props} />,
    },
    toughest && {
      id: 'toughest',
      background: 'purple',
      summary: `The one that fought back: ${toughest.grade.label}, ${toughest.attempts} tries.`,
      render: (props) => <Toughest {...props} climb={toughest} />,
    },
    {
      id: 'places',
      background: 'green',
      summary: `You climbed most at ${places[0].gym.name}.`,
      render: (props) => <Places {...props} />,
    },
    {
      id: 'card',
      background: 'grey',
      summary: `That was your ${recap.year}.`,
      render: (props) => <ShareCard {...props} />,
    },
  ];
  return slides.filter((slide) => !!slide);
}

function Big({ children, ink, size = 52 }: { children: ReactNode; ink: string; size?: number }) {
  return (
    <Text
      maxFontSizeMultiplier={1.15}
      style={{ fontFamily: fonts.display, fontSize: size, lineHeight: size * 1.1, color: ink }}
    >
      {children}
    </Text>
  );
}

function Line({ children, ink }: { children: ReactNode; ink: string }) {
  return (
    <Text maxFontSizeMultiplier={1.3} style={[styles.line, { color: ink }]}>
      {children}
    </Text>
  );
}

function BigHold({ climb, size, glossy }: { climb: Climb; size: number; glossy?: boolean }) {
  return (
    <Hold
      color={climb.holdColor}
      shape={climb.shape}
      difficulty={climb.grade.difficulty}
      attempts={climb.attempts}
      size={size}
      glossy={glossy}
    />
  );
}

/** A handful of holds tumbles down and lands around the title. */
function Intro({ recap, person, width, height, ink }: SlideProps) {
  // Anything already orange would vanish into the background.
  const cast = recap.climbs.filter((climb) => climb.holdColor !== 'orange').slice(-7);
  const spots = [
    [0.02, 0.02, 0.42],
    [0.5, 0.0, 0.46],
    [0.24, 0.17, 0.44],
    [0.62, 0.2, 0.36],
    [0.0, 0.7, 0.4],
    [0.36, 0.75, 0.42],
    [0.66, 0.67, 0.38],
  ];
  return (
    <View style={{ flex: 1 }}>
      {cast.map((climb, i) => {
        const [x, y, size] = spots[i];
        return (
          <Pop
            key={climb.id}
            delay={i * 70}
            from={-height * 0.7}
            spin={i % 2 ? 80 : -80}
            style={{ position: 'absolute', left: x * width, top: y * height }}
          >
            <BigHold climb={climb} size={size * width} />
          </Pop>
        );
      })}
      <Pop delay={500} style={[styles.pad, { marginTop: height * 0.41 }]}>
        <Big ink={ink} size={58}>
          {person.name}, what a year.
        </Big>
        <Line ink={ink}>{recap.year}, from the ground up.</Line>
      </Pop>
    </View>
  );
}

/** Every climb of the year on one wall. */
function Total({ recap, width, height, ink }: SlideProps) {
  const inner = width - 40;
  const room = height - 230;
  // Enough columns that the whole year fits the space, however many climbs there were.
  const columns = Math.max(5, Math.ceil(Math.sqrt((recap.climbs.length * inner * 0.86) / room)));
  const rows: Climb[][] = [];
  for (let i = 0; i < recap.climbs.length; i += columns) {
    rows.push(recap.climbs.slice(i, i + columns));
  }
  const cell = inner / columns;
  return (
    <View style={[styles.pad, { flex: 1 }]}>
      <Pop>
        <Big ink={ink} size={130}>
          {recap.climbs.length}
        </Big>
      </Pop>
      <Pop delay={120}>
        <Line ink={ink}>climbs, over {plural(recap.days, 'day')} on the wall.</Line>
      </Pop>
      <View style={{ marginTop: 18 }}>
        {rows.map((row, i) => (
          <Pop key={i} delay={250 + i * 60} from={-80} style={{ height: cell * 0.86 }}>
            <HoldField climbs={row} columns={columns} width={inner} background="black" />
          </Pop>
        ))}
      </View>
    </View>
  );
}

/** Twelve stacks of holds. The tallest one is the month. */
function Months({ recap, width, height, ink }: SlideProps) {
  const inner = width - 40;
  const column = inner / 12;
  const most = recap.months[recap.busiest].length;
  const step = Math.min(column * 0.8, (height - 270) / most);
  return (
    <View style={[styles.pad, { flex: 1, justifyContent: 'space-between', paddingBottom: 24 }]}>
      <View>
        <Pop>
          <Big ink={ink}>{months[recap.busiest]} was your month.</Big>
        </Pop>
        <Pop delay={120}>
          <Line ink={ink}>{plural(most, 'climb')}. Your forearms remember.</Line>
        </Pop>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        {recap.months.map((climbs, i) => (
          <Pop
            key={i}
            delay={250 + i * 50}
            from={-160}
            style={{ width: column, alignItems: 'center', gap: 6 }}
          >
            <View style={{ opacity: i === recap.busiest ? 1 : 0.45 }}>
              <HoldField
                climbs={climbs}
                columns={1}
                width={column}
                rowHeight={step}
                background="white"
                fromBottom
              />
            </View>
            <Text
              allowFontScaling={false}
              style={[styles.month, { color: ink, fontSize: i === recap.busiest ? 18 : 13 }]}
            >
              {months[i][0]}
            </Text>
          </Pop>
        ))}
      </View>
    </View>
  );
}

function Falls({ recap, width, ink }: SlideProps) {
  const notYet = recap.climbs.length - recap.sends;
  // The chalkiest hold of the year, or the closest thing to it. Red would blend in.
  const chalky = [...recap.climbs]
    .filter((climb) => climb.holdColor !== 'red')
    .sort((a, b) => b.attempts - a.attempts)[0];
  return (
    <View style={[styles.pad, { flex: 1, justifyContent: 'center', gap: 8 }]}>
      {chalky && (
        <Pop from={-300} spin={-50} style={{ alignSelf: 'center' }}>
          <BigHold climb={chalky} size={width * 0.72} />
        </Pop>
      )}
      <Pop delay={200}>
        <Big ink={ink} size={64}>
          {plural(recap.attempts, 'try', 'tries')}.
        </Big>
      </Pop>
      <Pop delay={320}>
        <Line ink={ink}>
          {recap.falls} didn’t stick. {recap.sends} did, and that’s why.
          {notYet > 0 && ` ${notYet} not yet. See ${notYet === 1 ? 'it' : 'them'} next year.`}
        </Line>
      </Pop>
    </View>
  );
}

function Flashes({ recap, width, height, ink }: SlideProps) {
  const shown = recap.flashes.filter((climb) => climb.holdColor !== 'yellow').slice(-6);
  const size = width * 0.34;
  return (
    <View style={[styles.pad, { flex: 1, justifyContent: 'center', gap: 4 }]}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          maxHeight: height * 0.5,
          marginBottom: 12,
        }}
      >
        {shown.map((climb, i) => (
          <Pop key={climb.id} delay={i * 80} from={i % 2 ? 140 : -140} spin={i % 2 ? 40 : -40}>
            <BigHold climb={climb} size={size * 0.92} glossy />
          </Pop>
        ))}
      </View>
      <Pop delay={380}>
        <Big ink={ink} size={64}>
          {plural(recap.flashes.length, 'flash', 'flashes')}.
        </Big>
      </Pop>
      <Pop delay={480}>
        <Line ink={ink}>First try. No warning. No chalk left behind.</Line>
      </Pop>
    </View>
  );
}

function Colour({ recap, width, ink }: SlideProps) {
  if (!recap.topColor) return null;
  const { id, count } = recap.topColor;
  const sample = recap.climbs.filter((climb) => climb.holdColor === id).slice(-9);
  return (
    <View style={[styles.pad, { flex: 1, justifyContent: 'center', gap: 4 }]}>
      <Pop>
        <Big ink={ink} size={76}>
          {holdColors[id].name}
        </Big>
      </Pop>
      <Pop delay={120}>
        <Big ink={ink} size={40}>
          was your colour.
        </Big>
      </Pop>
      <Pop delay={240}>
        <Line ink={ink}>{plural(count, 'climb')} on it. Coincidence? No.</Line>
      </Pop>
      {/* A pale panel behind, because these holds match the background by definition. */}
      <Pop delay={360} from={120} style={[styles.panel, { marginTop: 20 }]}>
        <HoldField climbs={sample} columns={3} width={width * 0.62} background="white" />
      </Pop>
    </View>
  );
}

function Toughest({ recap, climb, width, ink }: SlideProps & { climb: Climb }) {
  const place = recap.places.find(({ gym }) => gym.id === climb.gymId);
  return (
    <View style={[styles.pad, { flex: 1, justifyContent: 'center', gap: 6 }]}>
      <Pop>
        <Big ink={ink} size={44}>
          The one that fought back.
        </Big>
      </Pop>
      <Pop delay={200} from={-260} spin={60} style={[styles.panel, { marginVertical: 14 }]}>
        <BigHold climb={climb} size={width * 0.58} />
      </Pop>
      <Pop delay={420}>
        <Big ink={ink} size={34}>
          {climb.grade.label}, {climb.attempts} tries.
        </Big>
        <Line ink={ink}>
          {place?.gym.name}, {months[new Date(climb.date).getMonth()]}.
          {climb.caption ? ` You wrote: “${climb.caption}”` : ' You went back anyway.'}
        </Line>
      </Pop>
    </View>
  );
}

function Places({ recap, width, ink }: SlideProps) {
  const places = recap.places.slice(0, 4);
  return (
    <View style={[styles.pad, { flex: 1, justifyContent: 'center', gap: 10 }]}>
      <Pop>
        <Big ink={ink} size={44}>
          {places.length === 1 ? 'One place. All year.' : `${places[0].gym.name} saw you most.`}
        </Big>
      </Pop>
      <View style={{ marginTop: 10, gap: 10 }}>
        {places.map(({ gym, count, hardest }, i) => (
          <Pop key={gym.id} delay={180 + i * 110} from={90} style={styles.place}>
            {hardest ? (
              <BigHold climb={hardest} size={width * 0.2} />
            ) : (
              <View style={{ width: width * 0.2, height: width * 0.2 }} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.placeName, { color: holdColors.white.on }]}>{gym.name}</Text>
              <Text style={[styles.placeText, { color: holdColors.white.on }]}>
                {plural(count, 'climb')}
                {hardest ? `, hardest ${hardest.grade.label}` : ''}
              </Text>
            </View>
          </Pop>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 20 },
  line: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 27, marginTop: 4 },
  month: { fontFamily: fonts.display },
  panel: {
    alignSelf: 'center',
    padding: 14,
    borderRadius: 28,
    backgroundColor: '#F3F7F8',
  },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 22,
    backgroundColor: '#F3F7F8',
  },
  placeName: { fontFamily: fonts.display, fontSize: 21 },
  placeText: { fontFamily: fonts.body, fontSize: 16 },
});
