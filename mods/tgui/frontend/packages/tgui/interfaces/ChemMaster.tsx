import { useState } from 'react';
import {
  Box,
  Button,
  ColorBox,
  Icon,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { MedicalReadout } from './common/MedicalReadout';

type Mixture = {
  volume: number;
  capacity: number;
  chemicals: { id: string; name: string; color: string; volume: number }[];
};
type Sprite = { id: number | string; image: string };
type Data = {
  container?: Mixture;
  buffer: Mixture;
  analysis?: string;
  sloppy: boolean;
  toBeaker: boolean;
  condiments?: boolean;
  pillCapacity?: number;
  pillCount?: number;
  pillSprite: number;
  bottleSprite: string;
  pills: Sprite[];
  bottles: Sprite[];
  pillDosage: number;
  bottleDosage: number;
  blisterDosage: number;
  slots: number;
  maxCount: number;
  maxPill: number;
  maxBottle: number;
  maxBlister: number;
};
const units = (n: number) => +n.toFixed(2) + ' u';

export function ChemMaster() {
  const { data: d, act } = useBackend<Data>();
  const [custom, setCustom] = useState(30);
  return (
    <Window theme="medical" width={615} height={580}>
      <Window.Content scrollable>
        <Section
          title="Transfer · custom amount"
          buttons={
            <NumberInput
              value={custom}
              width="75px"
              unit="u"
              minValue={0.01}
              maxValue={200}
              step={1}
              onChange={setCustom}
            />
          }
        >
          <Button
            icon="filter"
            disabled={!d.container}
            onClick={() => act('toggle_sloppy')}
            tooltip={
              d.sloppy
                ? 'May transfer contaminants'
                : 'Purification may reduce yield'
            }
          >
            {d.sloppy ? 'Quick' : 'Thorough'} extraction
          </Button>
          <Button
            icon={d.toBeaker ? 'flask' : 'trash'}
            color={d.toBeaker ? 'good' : 'bad'}
            disabled={!d.container}
            onClick={() => act('toggle')}
          >
            Buffer → {d.toBeaker ? 'Container' : 'Disposal'}
          </Button>
        </Section>
        <MixturePanel custom={custom} />
        <MixturePanel custom={custom} buffer />
        {d.analysis && (
          <Section
            title="Analysis"
            buttons={
              <Button icon="times" onClick={() => act('main')}>
                Close
              </Button>
            }
          >
            <MedicalReadout html={d.analysis} />
          </Section>
        )}
        {typeof d.pillCount === 'number' && (
          <Section
            title={'Pill bottle · ' + d.pillCount + ' / ' + d.pillCapacity}
            buttons={
              <Button icon="eject" onClick={() => act('ejectp')}>
                Eject
              </Button>
            }
          >
            {['dissolve_pill', 'dissolve_until_full'].map((action, i) => (
              <Button
                key={action}
                disabled={
                  !d.container ||
                  !d.pillCount ||
                  d.buffer.volume >= d.buffer.capacity
                }
                onClick={() => act(action)}
              >
                {i ? 'Liquify until full' : 'Liquify one pill'}
              </Button>
            ))}
          </Section>
        )}
        {d.condiments ? (
          <Section title="Production">
            <Button disabled={!d.container} onClick={() => act('createbottle')}>
              Create condiment bottle · 50 u max
            </Button>
          </Section>
        ) : (
          <Production />
        )}
      </Window.Content>
    </Window>
  );
}

function MixturePanel({
  buffer = false,
  custom,
}: {
  buffer?: boolean;
  custom: number;
}) {
  const { data: d, act } = useBackend<Data>();
  const mix = buffer ? d.buffer : d.container;
  const destination = buffer ? (d.toBeaker ? d.container : null) : d.buffer;
  const disabled =
    !d.container ||
    !!(destination && destination.volume >= destination.capacity);
  const disposal = buffer && !d.toBeaker;
  return (
    <Section
      title={buffer ? 'Buffer' : 'Container'}
      buttons={
        !buffer &&
        (d.buffer.volume ? (
          <Button.Confirm color="bad" icon="eject" onClick={() => act('eject')}>
            Eject & clear buffer
          </Button.Confirm>
        ) : (
          <Button icon="eject" disabled={!mix} onClick={() => act('eject')}>
            Eject
          </Button>
        ))
      }
    >
      {!mix ? (
        <Box color="label" height="4em">
          Insert a container
        </Box>
      ) : (
        <>
          <Stack align="center" mb={0.5}>
            <Stack.Item grow>
              <Box
                height="1.35em"
                backgroundColor="rgba(0,0,0,0.4)"
                style={{
                  display: 'flex',
                  border: '1px solid rgba(140, 185, 210, 0.25)',
                  borderRadius: '2px',
                  overflow: 'hidden',
                }}
              >
                {mix.chemicals.map((r) => (
                  <Box
                    key={r.id}
                    backgroundColor={r.color?.slice(0, 7) || 'grey'}
                    width={(100 * r.volume) / mix.capacity + '%'}
                  />
                ))}
              </Box>
            </Stack.Item>
            <Stack.Item
              bold
              minWidth="74px"
              textAlign="right"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {+mix.volume.toFixed(2)} / {mix.capacity} u
            </Stack.Item>
          </Stack>
          <Box style={{ maxHeight: '8em', overflowY: 'auto' }}>
            {!mix.chemicals.length && <Box color="label">Empty</Box>}
            {mix.chemicals.map(({ id, name, color, volume }) => (
              <Stack key={id} align="center" mb={0.4}>
                <Stack.Item>
                  <ColorBox color={color?.slice(0, 7) || 'grey'} />
                </Stack.Item>
                <Stack.Item grow minWidth={0}>
                  <Box style={{ overflowWrap: 'anywhere' }}>{name}</Box>
                </Stack.Item>
                <Stack.Item>{units(volume)}</Stack.Item>
                <Stack.Item>
                  {[1, 5, 10, custom, volume].map((value, i) => (
                    <Button
                      key={i}
                      mr={0.3}
                      color={disposal ? 'bad' : undefined}
                      disabled={disabled}
                      tooltip={
                        disposal
                          ? 'Dispose'
                          : buffer
                            ? 'Return to container'
                            : 'Add to buffer'
                      }
                      onClick={() =>
                        act(buffer ? 'remove' : 'add', { id, value })
                      }
                    >
                      {['1', '5', '10', units(custom), 'All'][i]}
                    </Button>
                  ))}
                  <Button
                    icon="search"
                    tooltip="Analyze"
                    content="Analyze"
                    onClick={() => act('analyze', { id })}
                  />
                </Stack.Item>
              </Stack>
            ))}
          </Box>
        </>
      )}
    </Section>
  );
}

function Production() {
  const { data: d, act } = useBackend<Data>();
  const [count, setCount] = useState(10);
  const [picker, setPicker] = useState('');
  const dose = (type: string, value: number, max: number) => (
    <NumberInput
      value={value}
      minValue={0.01}
      maxValue={max}
      step={1}
      unit="u"
      width="70px"
      disabled={!d.container}
      onChange={(value) => act(type + '_dosage', { value })}
    />
  );
  const sprite = (
    type: string,
    sprites: Sprite[],
    selected: string | number,
  ) => {
    const image = sprites.find((s) => s.id === selected)?.image;
    return (
      <Button
        width="36px"
        height="26px"
        p={0}
        textAlign="center"
        disabled={!d.container}
        selected={picker === type}
        tooltip={'Choose ' + type + ' appearance'}
        onClick={() => setPicker(picker === type ? '' : type)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {image ? (
          <img
            height={20}
            alt={type}
            src={'data:image/png;base64,' + image}
            style={{ imageRendering: 'pixelated' }}
          />
        ) : (
          '?'
        )}
      </Button>
    );
  };
  return (
    <Section title="Production · maximum dose">
      <Stack vertical g={0.75}>
        <Stack.Item>
          <Stack align="center" g={0.5}>
            <Stack.Item width="36px">
              {sprite('pill', d.pills, d.pillSprite)}
            </Stack.Item>
            <Stack.Item>{dose('pill', d.pillDosage, d.maxPill)}</Stack.Item>
            <Stack.Item>
              <Button
                disabled={!d.container || d.buffer.volume < 1}
                onClick={() => act('createpill', { value: 1 })}
              >
                Create pill
              </Button>
            </Stack.Item>
            <Stack.Item>
              <NumberInput
                width="55px"
                value={count}
                minValue={1}
                maxValue={d.maxCount}
                step={1}
                onChange={setCount}
              />
            </Stack.Item>
            <Stack.Item>
              <Button
                disabled={!d.container || d.buffer.volume < count}
                onClick={() => act('createpill', { value: count })}
              >
                Create {count} pills
              </Button>
            </Stack.Item>
          </Stack>
        </Stack.Item>
        <Stack.Item>
          <Stack align="center" g={0.5}>
            <Stack.Item width="36px" textAlign="center" color="label">
              <Icon name="th" size={1.2} />
            </Stack.Item>
            <Stack.Item>
              {dose('blister', d.blisterDosage, d.maxBlister)}
            </Stack.Item>
            <Stack.Item>
              <Stack g={0.5}>
                {[2, 4, 6].map((value) => (
                  <Stack.Item key={value}>
                    <Button
                      disabled={!d.container}
                      selected={value === d.slots}
                      onClick={() => act('blister_type', { value })}
                    >
                      {value} slots
                    </Button>
                  </Stack.Item>
                ))}
              </Stack>
            </Stack.Item>
            <Stack.Item>
              <Button
                disabled={!d.container || d.buffer.volume < d.slots}
                onClick={() => act('createkonvalutka')}
              >
                Create blister
              </Button>
            </Stack.Item>
          </Stack>
        </Stack.Item>
        <Stack.Item>
          <Stack align="center" g={0.5}>
            <Stack.Item width="36px">
              {sprite('bottle', d.bottles, d.bottleSprite)}
            </Stack.Item>
            <Stack.Item>
              {dose('bottle', d.bottleDosage, d.maxBottle)}
            </Stack.Item>
            <Stack.Item>
              <Button
                disabled={!d.container || d.buffer.volume <= 0}
                tooltip={
                  !d.container
                    ? 'Insert a container first'
                    : d.buffer.volume <= 0
                      ? 'Buffer is empty'
                      : undefined
                }
                onClick={() => act('createbottle')}
              >
                Create bottle
              </Button>
            </Stack.Item>
          </Stack>
        </Stack.Item>
        {picker && (
          <Stack.Item>
            <Stack wrap g={0.5}>
              {(picker === 'pill' ? d.pills : d.bottles).map(
                ({ image, id }) => (
                  <Stack.Item key={id}>
                    <Button
                      selected={
                        id ===
                        (picker === 'pill' ? d.pillSprite : d.bottleSprite)
                      }
                      onClick={() => {
                        act(picker + '_sprite', { value: id });
                        setPicker('');
                      }}
                    >
                      <img
                        width={32}
                        src={'data:image/png;base64,' + image}
                        style={{ imageRendering: 'pixelated' }}
                      />
                    </Button>
                  </Stack.Item>
                ),
              )}
            </Stack>
          </Stack.Item>
        )}
      </Stack>
    </Section>
  );
}
