import { filter, sortBy } from 'common/collections';
import { BooleanLike, classes } from 'common/react';
import { createSearch } from 'common/string';
import { Component } from 'inferno';
import { useBackend, useLocalState } from '../backend';
import {
  Box,
  Button,
  ByondUi,
  Dropdown,
  Input,
  NoticeBox,
  Section,
  Stack,
} from '../components';
import { Window } from '../layouts';

type Camera = {
  name: string;
  ref: string;
};

type Network = {
  tag: string;
  has_access: BooleanLike;
};

type Data = {
  activeCamera: (Camera & { status: BooleanLike }) | null;
  cameras: Camera[];
  can_spy: BooleanLike;
  mapRef: string;
  networks?: Network[];
  current_network?: string | null;
  PC_hasheader?: BooleanLike;
  PC_stationtime?: string;
  PC_batterypercent?: string;
  PC_showbatteryicon?: BooleanLike;
  PC_showshutdown?: BooleanLike;
  PC_showexitprogram?: BooleanLike;
};

/**
 * Returns previous and next camera refs relative to the currently
 * active camera.
 */
export const prevNextCamera = (
  cameras: Camera[],
  activeCamera: (Camera & { status: BooleanLike }) | null
) => {
  if (!activeCamera || cameras.length < 2) {
    return [];
  }

  const index = cameras.findIndex((camera) => camera.ref === activeCamera.ref);

  switch (index) {
    case -1:
      return [cameras[cameras.length - 1].ref, cameras[0].ref];

    case 0:
      if (cameras.length === 2) {
        return [cameras[1].ref, cameras[1].ref];
      }
      return [cameras[cameras.length - 1].ref, cameras[index + 1].ref];

    case cameras.length - 1:
      if (cameras.length === 2) {
        return [cameras[0].ref, cameras[0].ref];
      }
      return [cameras[index - 1].ref, cameras[0].ref];

    default:
      return [cameras[index - 1].ref, cameras[index + 1].ref];
  }
};

/**
 * Camera selector.
 *
 * Filters cameras, applies search terms and sorts them alphabetically.
 */
export const selectCameras = (cameras: Camera[], searchText = ''): Camera[] => {
  let queriedCameras = filter((camera: Camera) => Boolean(camera.name))(
    cameras
  ) as Camera[];
  if (searchText) {
    const testSearch = createSearch(
      searchText,
      (camera: Camera) => camera.name
    );
    queriedCameras = filter(testSearch)(queriedCameras) as Camera[];
  }
  queriedCameras = sortBy((camera: Camera) => camera.name)(
    queriedCameras
  ) as Camera[];

  return queriedCameras;
};

class MapSync extends Component<{ mapRef: string; onReady: () => void }> {
  timerId: ReturnType<typeof setTimeout> | null = null;

  scheduleRefresh() {
    if (this.timerId) {
      clearTimeout(this.timerId);
    }
    this.timerId = setTimeout(() => {
      this.timerId = null;
      this.props.onReady();
    }, 100);
  }

  componentDidMount() {
    if (this.props.mapRef) {
      this.scheduleRefresh();
    }
  }

  componentDidUpdate(prevProps) {
    if (this.props.mapRef && this.props.mapRef !== prevProps.mapRef) {
      this.scheduleRefresh();
    }
  }

  componentWillUnmount() {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  render() {
    return null;
  }
}

const NtosBar = (props, context) => {
  const { act, data } = useBackend<Data>(context);
  const {
    PC_stationtime,
    PC_batterypercent,
    PC_showbatteryicon,
    PC_showshutdown,
    PC_showexitprogram,
  } = data;

  return (
    <Stack align="center" justify="space-between" mb={0.5}>
      <Stack.Item>
        <Box bold inline mr={2}>
          {PC_stationtime}
        </Box>
        {Boolean(PC_showbatteryicon && PC_batterypercent) && (
          <Box inline color="label">
            Battery: {PC_batterypercent}
          </Box>
        )}
      </Stack.Item>
      <Stack.Item>
        <Stack>
          {Boolean(PC_showexitprogram) && (
            <>
              <Stack.Item>
                <Button
                  icon="window-minimize"
                  tooltip="Minimize Program"
                  onClick={() => act('PC_minimize')}
                />
              </Stack.Item>
              <Stack.Item>
                <Button
                  icon="times"
                  tooltip="Exit Program"
                  onClick={() => act('PC_exit')}
                />
              </Stack.Item>
            </>
          )}
          {Boolean(PC_showshutdown) && (
            <Stack.Item>
              <Button
                icon="power-off"
                tooltip="Shutdown"
                onClick={() => act('PC_shutdown')}
              />
            </Stack.Item>
          )}
        </Stack>
      </Stack.Item>
    </Stack>
  );
};

export const CameraConsole = (props, context) => {
  const { data } = useBackend<Data>(context);
  const { PC_hasheader } = data;

  return (
    <Window width={850} height={708}>
      <Window.Content>
        {PC_hasheader ? (
          <Stack fill vertical>
            <Stack.Item>
              <NtosBar />
            </Stack.Item>
            <Stack.Item grow>
              <CameraContent />
            </Stack.Item>
          </Stack>
        ) : (
          <CameraContent />
        )}
      </Window.Content>
    </Window>
  );
};

export const CameraContent = (props, context) => {
  const { act, data } = useBackend<Data>(context);
  const [searchText, setSearchText] = useLocalState(context, 'searchText', '');

  return (
    <Stack fill>
      <MapSync mapRef={data.mapRef} onReady={() => act('refresh_map')} />
      <Stack.Item grow basis={0} minWidth="200px">
        <CameraSelector searchText={searchText} setSearchText={setSearchText} />
      </Stack.Item>
      <Stack.Item grow={3} basis={0}>
        <CameraControls searchText={searchText} />
      </Stack.Item>
    </Stack>
  );
};

const CameraSelector = (props, context) => {
  const { act, data } = useBackend<Data>(context);
  const { searchText, setSearchText } = props;
  const { activeCamera, networks = [], current_network } = data;
  const cameras = selectCameras(data.cameras || [], searchText);

  return (
    <Stack fill vertical>
      {Boolean(networks.length) && (
        <Stack.Item>
          <Dropdown
            width="100%"
            displayText={current_network || 'Select a network'}
            selected={current_network || undefined}
            options={networks.map((network) => ({
              displayText: network.has_access
                ? network.tag
                : `${network.tag} (Locked)`,
              value: network.tag,
            }))}
            onSelected={(network) => act('switch_network', { network })}
          />
        </Stack.Item>
      )}
      <Stack.Item>
        <Input
          autoFocus
          fluid
          mt={networks.length ? 0 : 1}
          placeholder="Search for a camera"
          onInput={(e, value) => setSearchText(value)}
          onChange={(e, value) => setSearchText(value)}
          value={searchText}
        />
      </Stack.Item>
      <Stack.Item grow>
        <Section fill scrollable>
          {cameras.map((camera) => (
            // We're not using the Button component here because performance
            // would be absolutely abysmal (50+ ms for each re-render).
            <div
              key={camera.ref}
              title={camera.name}
              className={classes([
                'Button',
                'Button--fluid',
                'Button--color--transparent',
                'Button--ellipsis',
                activeCamera?.ref === camera.ref
                  ? 'Button--selected'
                  : 'candystripe',
              ])}
              onClick={() =>
                act('switch_camera', {
                  camera: camera.ref,
                })
              }
            >
              {camera.name}
            </div>
          ))}
        </Section>
      </Stack.Item>
    </Stack>
  );
};

const CameraControls = (props: { searchText: string }, context) => {
  const { act, data } = useBackend<Data>(context);
  const { activeCamera, can_spy, mapRef } = data;
  const { searchText } = props;

  const cameras = selectCameras(data.cameras || [], searchText);

  const [prevCamera, nextCamera] = prevNextCamera(cameras, activeCamera);

  return (
    <Section fill>
      <Stack fill vertical>
        <Stack.Item>
          <Stack fill>
            <Stack.Item grow>
              {activeCamera?.status ? (
                <NoticeBox info>{activeCamera.name}</NoticeBox>
              ) : (
                <NoticeBox danger>No input signal</NoticeBox>
              )}
            </Stack.Item>

            {Boolean(can_spy) && (
              <Stack.Item>
                <Button
                  icon="magnifying-glass"
                  tooltip="Track Person"
                  onClick={() => act('start_tracking')}
                />
              </Stack.Item>
            )}

            <Stack.Item>
              <Button
                icon="chevron-left"
                disabled={!prevCamera}
                onClick={() =>
                  act('switch_camera', {
                    camera: prevCamera,
                  })
                }
              />
            </Stack.Item>

            <Stack.Item>
              <Button
                icon="chevron-right"
                disabled={!nextCamera}
                onClick={() =>
                  act('switch_camera', {
                    camera: nextCamera,
                  })
                }
              />
            </Stack.Item>
          </Stack>
        </Stack.Item>
        <Stack.Item grow>
          {Boolean(mapRef) && (
            <ByondUi
              height="100%"
              width="100%"
              params={{
                id: mapRef,
                type: 'map',
              }}
            />
          )}
        </Stack.Item>
      </Stack>
    </Section>
  );
};
