<template>
  <q-dialog v-model="visible" persistent>
    <q-card style="min-width: 25em">
      <q-form @submit="onSubmit">
        <q-card-section>
          <div class="text-h6">{{ $t("page.privileges") }}</div>
        </q-card-section>

        <q-card-section>
          <div class="row q-col-gutter-x-md">
            <q-input
              outlined
              dense
              v-model="form.name"
              :label="$t('label.name')"
              lazy-rules
              :rules="[
                val => (val && val.length > 0) || $t('placeholder.inputText')
              ]"
              class="col-6"
            />
            <q-input
              outlined
              dense
              v-model="form.path"
              :label="$t('label.path')"
              lazy-rules
              :rules="[
                val => (val && val.length > 0) || $t('placeholder.inputText')
              ]"
              class="col-6"
            />
          </div>

          <div class="row q-col-gutter-x-md">
            <q-input
              outlined
              dense
              v-model="form.component"
              :label="$t('label.component')"
              lazy-rules
              :rules="[
                val => (val && val.length > 0) || $t('placeholder.inputText')
              ]"
              class="col-6"
            />
            <q-select
              outlined
              dense
              v-model="form.redirect"
              :label="$t('label.redirect')"
              :options="subset"
              emit-value
              option-value="id"
              option-label="name"
              style="width: 50%"
              class="col-6"
            />
          </div>

          <div v-if="!form.redirect" class="row q-gutter-xs">
            <q-chip
              v-for="(item, idx) in options"
              :key="idx"
              :selected="form.actions?.includes(item.name)"
              :color="actionTypes[item.name]"
            >
              {{ $t(item.name) }}
            </q-chip>
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            title="cancel"
            type="reset"
            unelevated
            :label="$t('action.cancel')"
            v-close-popup
          />
          <q-btn
            title="submit"
            type="submit"
            flat
            :label="$t('action.submit')"
            color="primary"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>

  <q-table
    flat
    ref="subTableRef"
    :rows="rows"
    :columns="columns"
    row-key="id"
    :loading="loading"
    :filter="filter"
    binary-state-sort
    @request="onRequest"
    hide-header
    hide-bottom
    :pagination="{ rowsPerPage: 0 }"
    class="full-width bg-transparent"
  >
    <template v-slot:header="props">
      <q-tr :props="props">
        <q-th auto-width />
        <q-th v-for="col in props.cols" :key="col.name" :props="props">
          {{ $t(`label.${col.label}`) }}
        </q-th>
      </q-tr>
    </template>

    <template v-slot:body="props">
      <q-tr :props="props">
        <q-td auto-width>
          <q-btn
            v-if="props.row.count > 0"
            title="expand"
            round
            flat
            dense
            @click="props.expand = !props.expand"
            :icon="
              props.expand
                ? 'sym_r_keyboard_arrow_down'
                : 'sym_r_keyboard_arrow_right'
            "
          />
          <div v-else style="width: 40px"></div>
        </q-td>
        <q-td v-for="col in props.cols" :key="col.name">
          <div v-if="col.name === 'id'" class="text-right">
            <q-btn
              v-if="hasAction($route.name, 'modify')"
              title="modify"
              padding="xs"
              flat
              round
              color="primary"
              :icon="actionIcon('modify')"
              @click="saveRow(props.row)"
            />
            <q-btn
              v-if="props.row.enabled && hasAction($route.name, 'disable')"
              title="disable"
              padding="xs"
              flat
              round
              color="warning"
              :icon="actionIcon('disable')"
              @click="disableRow(props.row.id)"
            />
            <q-btn
              v-else-if="hasAction($route.name, 'enable')"
              title="enable"
              padding="xs"
              flat
              round
              color="positive"
              :icon="actionIcon('enable')"
              @click="enableRow(props.row.id)"
            />
          </div>
          <div v-else-if="col.name === 'name'">
            <q-icon
              :name="`sym_r_${pageIcons[props.row.name]}`"
              size="sm"
              class="q-pr-sm"
            />{{ $t(`page.${col.value}`) }}
          </div>
          <div v-else-if="col.name === 'actions'">
            <q-chip
              v-for="(item, index) in visibleArray<string>(
                props.row.actions,
                3
              )"
              :key="index"
              :label="$t(`action.${item}`)"
              :color="actionTypes[item]"
              text-color="white"
              class="q-mr-sm"
              size="sm"
            />
            <template v-if="props.row.actions && props.row.actions.length > 3">
              <q-chip
                color="primary"
                text-color="white"
                class="q-mr-sm"
                size="sm"
              >
                + {{ props.row.actions.length - 3 }}
                <q-tooltip>
                  <q-chip
                    v-for="(item, index) in props.row.actions.slice(3)"
                    :key="index"
                    :label="$t(`action.${item}`)"
                    :color="actionTypes[item]"
                    text-color="white"
                    class="q-mr-sm"
                    size="sm"
                  />
                </q-tooltip>
              </q-chip>
            </template>
          </div>
          <div v-else-if="col.name === 'enabled'">
            <q-badge
              :color="props.row.enabled ? 'positive' : 'negative'"
              rounded
              class="q-mr-xs"
            />
            {{ props.row.enabled ? $t("label.yes") : $t("label.no") }}
          </div>
          <span v-else>{{ col.value }}</span>
        </q-td>
      </q-tr>
      <q-tr v-show="props.expand" :props="props">
        <q-td colspan="100%" class="q-pr-none">
          <sub-page
            v-if="props.expand"
            :title="props.row.name"
            :superior-id="props.row.id"
            :options="options"
          />
        </q-td>
      </q-tr>
    </template>
  </q-table>
</template>

<script setup lang="ts">
import {
  enablePrivilege,
  disablePrivilege,
  modifyPrivilege,
  retrievePrivilegeSubset
} from "@/api/system/privileges";
import { actionTypes, pageIcons } from "@/constants";
import type { Dictionary, Privilege } from "@/types";
import { visibleArray, actionIcon, hasAction } from "@/utils";
import type { QTable, QTableColumn } from "quasar";
import { Notify } from "quasar";
import { onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const props = withDefaults(
  defineProps<{
    title: string;
    superiorId: number | null;
    options: Array<Dictionary>;
  }>(),
  {
    title: ""
  }
);

const visible = ref<boolean>(false);

const subTableRef = ref<QTable>();
const rows = ref<Array<Privilege>>([]);
const filter = ref("");
const loading = ref<boolean>(false);

const initialValues: Privilege = {
  id: null,
  name: "",
  superiorId: props.superiorId,
  path: "",
  component: "",
  actions: []
};
const form = ref<Privilege>({ ...initialValues });

const columns: QTableColumn<Privilege>[] = [
  { name: "name", label: "name", align: "left", field: "name", sortable: true },
  { name: "path", label: "path", align: "left", field: "path", sortable: true },
  { name: "actions", label: "actions", align: "left", field: "actions" },
  { name: "enabled", label: "enabled", align: "center", field: "enabled" },
  { name: "id", label: "actions", align: "center", field: "id" }
];

const subset = ref<Array<Privilege>>();

onMounted(() => {
  refresh();
});

/**
 * 查询列表
 */
async function onRequest() {
  loading.value = true;

  if (props.superiorId) {
    try {
      const res = await retrievePrivilegeSubset(props.superiorId);
      rows.value = res.data;
    } catch {
      rows.value = [];
    } finally {
      loading.value = false;
    }
  }
}

function refresh() {
  subTableRef.value?.requestServerInteraction();
}

async function enableRow(id: number) {
  try {
    await enablePrivilege(id);
    refresh();
    Notify.create({
      message: t("message.success", { action: t("action.enable") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.enable") }),
      type: "negative"
    });
  }
}

async function disableRow(id: number) {
  try {
    await disablePrivilege(id);
    refresh();
    Notify.create({
      message: t("message.success", { action: t("action.disable") }),
      type: "positive"
    });
  } catch {
    Notify.create({
      message: t("message.error", { action: t("action.disable") }),
      type: "negative"
    });
  }
}

function saveRow(row?: Privilege) {
  form.value = row ? { ...row } : { ...initialValues };

  visible.value = true;
}

async function onSubmit() {
  if (form.value.id) {
    try {
      await modifyPrivilege(form.value.id, form.value);
      visible.value = false;
      Notify.create({
        message: t("message.success", {
          action: form.value.id ? t("action.modify") : t("action.create")
        }),
        type: "positive"
      });

      refresh();
    } catch {
      Notify.create({
        message: t("message.error", {
          action: form.value.id ? t("action.modify") : t("action.create")
        }),
        type: "negative"
      });
    }
  }
}
</script>
