import { useState } from 'react';
import {
  Button,
  Collapsible,
  Icon,
  Input,
  Section,
  Stack,
} from 'tgui-core/components';
import { createSearch } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

const PATTERN_NUMBER = / \(([0-9]+)\)$/;

const searchFor = (searchText) =>
  createSearch(searchText, (thing) => thing.name);

const compareString = (a, b) => (a < b ? -1 : a > b);

const compareNumberedText = (a, b) => {
  const aName = a.name;
  const bName = b.name;

  if (!aName || !bName) {
    return 0;
  }

  // Check if aName and bName are the same except for a number at the end
  // e.g. Medibot (2) and Medibot (3)
  const aNumberMatch = aName.match(PATTERN_NUMBER);
  const bNumberMatch = bName.match(PATTERN_NUMBER);

  if (
    aNumberMatch &&
    bNumberMatch &&
    aName.replace(PATTERN_NUMBER, '') === bName.replace(PATTERN_NUMBER, '')
  ) {
    const aNumber = parseInt(aNumberMatch[1], 10);
    const bNumber = parseInt(bNumberMatch[1], 10);

    return aNumber - bNumber;
  }

  return compareString(aName, bName);
};

const BasicSection = (props) => {
  const { act } = useBackend();
  const { searchText, source, title, color = 'grey', open = false } = props;
  const things = source.filter(searchFor(searchText));
  things.sort(compareNumberedText);
  return (
    source.length > 0 && (
      <Collapsible
        open={open || Boolean(searchText)}
        color={color}
        title={`${title} - (${things.length})`}
      >
        {things.map((thing) => (
          <Button
            key={thing.ref}
            content={thing.name}
            onClick={() =>
              act('orbit', {
                ref: thing.ref,
              })
            }
          />
        ))}
      </Collapsible>
    )
  );
};

const OrbitedButton = (props) => {
  const { act } = useBackend();
  const { color, thing } = props;

  return (
    <Button
      content={thing.name}
      color={color}
      onClick={() =>
        act('orbit', {
          ref: thing.ref,
        })
      }
    />
  );
};

export const Orbit = () => {
  const { act, data } = useBackend();
  const { alive, antagonists, dead, ghosts, misc, npcs } = data;

  const [searchText, setSearchText] = useState('');

  const collatedAntagonists = {};
  for (const antagonist of antagonists) {
    for (const anta of antagonist.antag) {
      if (collatedAntagonists[anta] === undefined) {
        collatedAntagonists[anta] = [];
      }
      collatedAntagonists[anta].push(antagonist);
    }
  }

  const sortedAntagonists = Object.entries(collatedAntagonists);
  sortedAntagonists.sort((a, b) => {
    return compareString(a[0], b[0]);
  });

  const orbitMostRelevant = (searchText) => {
    for (const source of [antagonists, alive, ghosts, dead, npcs, misc]) {
      const member = source
        .filter(searchFor(searchText))
        .sort(compareNumberedText)[0];
      if (member !== undefined) {
        act('orbit', { ref: member.ref });
        break;
      }
    }
  };

  return (
    <Window width={500} height={650} title="Orbit">
      <Window.Content scrollable>
        <Section>
          <Stack>
            <Stack.Item align="center">
              <Icon name="search" mr={0.5} ml={0.5} />
            </Stack.Item>
            <Stack.Item grow>
              <Input
                placeholder="Search..."
                autoFocus
                fluid
                value={searchText}
                onInput={(_, value) => setSearchText(value)}
                onEnter={(_, value) => orbitMostRelevant(value)}
              />
            </Stack.Item>
            <Stack.Divider />
            <Stack.Item>
              <Button
                inline
                color="transparent"
                tooltip="Refresh"
                tooltipPosition="bottom-start"
                icon="sync-alt"
                onClick={() => act('refresh')}
              />
            </Stack.Item>
          </Stack>
        </Section>
        {antagonists.length > 0 && (
          <Collapsible
            open
            color="red"
            title={`Antagonists - (${antagonists.length})`}
          >
            {sortedAntagonists.map(([name, antags]) => (
              <Section key={name} title={name}>
                {antags
                  .filter(searchFor(searchText))
                  .sort(compareNumberedText)
                  .map((antag) => (
                    <OrbitedButton key={antag.ref} color="bad" thing={antag} />
                  ))}
              </Section>
            ))}
          </Collapsible>
        )}
        <Collapsible open color="blue" title={`Alive - (${alive.length})`}>
          {alive
            .filter(searchFor(searchText))
            .sort(compareNumberedText)
            .map((thing) => (
              <OrbitedButton key={thing.ref} color="good" thing={thing} />
            ))}
        </Collapsible>
        <Collapsible
          open={Boolean(searchText)}
          color="grey"
          title={`Ghosts - (${ghosts.length})`}
        >
          {ghosts
            .filter(searchFor(searchText))
            .sort(compareNumberedText)
            .map((thing) => (
              <OrbitedButton key={thing.ref} color="grey" thing={thing} />
            ))}
        </Collapsible>
        <BasicSection title="Dead" source={dead} searchText={searchText} />
        <BasicSection title="NPCs" source={npcs} searchText={searchText} />
        <BasicSection title="Misc" source={misc} searchText={searchText} />
      </Window.Content>
    </Window>
  );
};
