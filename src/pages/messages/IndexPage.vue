<script setup lang="ts">
import { Icon } from "@iconify/vue";
import type {
  TableInstance,
  FormInstance,
  FormRules,
  SelectOptionProps,
  ElTag,
  ElTreeSelect
} from "element-plus";
import { dayjs, ElMessage, ElMessageBox } from "element-plus";
import {
  createMessage,
  modifyMessage,
  removeMessage,
  publishMessage,
  revokeMessage,
  retrieveMessages
} from "@/api/messages";
import { retrieveDictionarySubset } from "@/api/dictionaries";
import { retrieveUsers } from "@/api/system/users";
import { retrieveGroupTree } from "@/api/system/groups";
import { retrieveRoles } from "@/api/system/roles";
import {
  actionTypes,
  DICT_KEY,
  messageStatus,
  messageScopeTypes
} from "@/constants";
import type {
  Filter,
  Pagination,
  Message,
  Dictionary,
  User,
  Role,
  MessageTarget,
  TreeNode
} from "@/types";
import { actionIcon, hasAction, visibleArray } from "@/utils";
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const datas = ref<Array<Message>>([]);
const total = ref<number>(0);

const targetOptions = ref<Array<{ label: string; value: number }>>([]);
const targetTree = ref<Array<TreeNode>>([]);
const typeOptions = ref<Array<Dictionary>>([]);

const visible = ref<boolean>(false);
const detailsVisible = ref<boolean>(false);
const loading = ref<boolean>(false);
const saveLoading = ref<boolean>(false);

const tableRef = ref<TableInstance>();
const pagination = reactive<Pagination>({
  page: 1,
  size: 10,
  descending: true
});

const filter = reactive<Filter<Message>>({
  title: { op: "eq", value: undefined }
});

const formRef = ref<FormInstance>();
const initialValues: Message = {
  id: null,
  title: "",
  scope: "ALL",
  type: null,
  targets: []
};
const form = ref<Message>({ ...initialValues });

const rules = reactive<FormRules<typeof form>>({
  title: [
    {
      required: true,
      message: t("placeholder.inputText", { field: t("label.title") }),
      trigger: "blur"
    }
  ],
  type: [
    {
      required: true,
      message: t("placeholder.selectText", { field: t("label.type") }),
      trigger: "blur"
    }
  ],
  scope: [
    {
      required: true,
      message: t("placeholder.selectText", { field: t("label.scope") }),
      trigger: "blur"
    }
  ],
  body: [
    {
      required: true,
      message: t("placeholder.inputText", { field: t("label.body") }),
      trigger: "blur"
    }
  ]
});

onMounted(async () => {
  await load();

  const typeRes = await retrieveDictionarySubset(DICT_KEY.MESSAGE_TYPE);
  typeOptions.value = typeRes.data;
});

/**
 * 分页变化
 * @param value 当前页码
 */
async function pageChange(currentPage: number, pageSize: number) {
  pagination.page = currentPage;
  pagination.size = pageSize;
  await load();
}

/**
 * 加载列表
 */
async function load() {
  loading.value = true;

  try {
    const res = await retrieveMessages(pagination, filter);
    datas.value = res.data.content;
    total.value = res.data.page.totalElements;
  } catch {
    datas.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

const searchTargets = async (value: string) => {
  switch (form.value.scope) {
    case "USER":
      await loadUsers(value);
      break;

    case "GROUP":
      await loadGroups();
      break;

    case "ROLE":
      await loadRoles(value);
      break;

    default:
      targetOptions.value = [];
      break;
  }
};

/**
 * 加载列表
 */
async function loadUsers(query: string) {
  try {
    const filter: Filter<User> = {
      fullName: { op: "like", value: query },
      enabled: { op: "eq", value: true }
    };
    const res = await retrieveUsers({ page: 1, size: 10 }, filter);
    targetOptions.value = res.data.content.map((row: User) => ({
      label: row.fullName,
      value: row.id
    }));
  } catch {
    targetOptions.value = [];
  }
}

/**
 * 加载列表
 */
async function loadGroups() {
  try {
    const res = await retrieveGroupTree();
    targetTree.value = res.data;
  } catch {
    targetOptions.value = [];
  }
}

/**
 * 加载列表
 */
async function loadRoles(query: string) {
  try {
    const filter: Filter<Role> = {
      name: { op: "like", value: query },
      enabled: { op: "eq", value: true }
    };
    const res = await retrieveRoles({ page: 1, size: 10 }, filter);
    targetOptions.value = res.data.content.map((row: Role) => ({
      label: row.name,
      value: row.id
    }));
  } catch {
    targetOptions.value = [];
  }
}

/**
 * 新增、编辑弹出框
 * @param row 数据
 */
async function saveRow(row?: Message) {
  targetOptions.value = [];
  targetTree.value = [];

  if (row) {
    const targets = row.targets || [];

    // 提取目标 ID
    const targetIds = targets.map(target =>
      typeof target === "number" ? target : target.id
    );

    // 先准备选项
    if (row.scope === "USER" || row.scope === "ROLE") {
      targetOptions.value = targets
        .filter((target): target is MessageTarget => typeof target !== "number")
        .map(target => ({
          label: target.name,
          value: target.id
        }));
    }

    // GROUP 先加载树
    if (row.scope === "GROUP") {
      await loadGroups();
    }

    form.value = {
      ...row,
      targets: targetIds
    };
  } else {
    form.value = { ...initialValues };
  }

  visible.value = true;
}

/**
 * 发布
 * @param row 数据
 */
async function publishRow(row: Message) {
  const id = row.id;
  if (!id) return;

  await ElMessageBox.confirm(
    t("tips.publishWarning", {
      data: row.title
    }),
    t("tips.confirm"),
    {
      showCancelButton: false,
      customClass: "demo",
      confirmButtonType: "success",
      confirmButtonClass: "w-full",
      confirmButtonText: t("tips.publishButtonText"),
      type: "success"
    }
  ).then(async () => {
    try {
      const res = await publishMessage(id);
      if (res.data) {
        row.status = "PUBLISHED";
        row.publishedAt = new Date();
      }
      ElMessage.success(t("message.success", { action: t("action.publish") }));
    } catch {
      ElMessage.error(t("message.error", { action: t("action.publish") }));
    }
  });
}

/**
 * 撤销
 * @param id 主键
 */
async function revokeRow(row: Message) {
  const id = row.id;
  if (!id) return;

  if (dayjs(new Date()).diff(row.publishedAt, "minute") > 30) {
    ElMessage.warning(t("tips.revokeTimeoutText"));
  }

  await ElMessageBox.confirm(
    t("tips.revokeWarning", {
      data: row.title
    }),
    t("tips.confirm"),
    {
      showCancelButton: false,
      confirmButtonType: "warning",
      confirmButtonClass: "w-full",
      confirmButtonText: t("tips.revokeButtonText"),
      type: "warning"
    }
  ).then(async () => {
    try {
      const res = await revokeMessage(id);
      if (res.data) {
        row.status = "REVOKED";
        row.publishedAt = undefined;
      }
      ElMessage.success(t("message.success", { action: t("action.revoke") }));
    } catch {
      ElMessage.error(t("message.error", { action: t("action.revoke") }));
    }
  });
}

/**
 * 详情
 * @param row 数据
 */
function showRow(row: Message) {
  form.value = row ? { ...row } : { ...initialValues };

  detailsVisible.value = true;
}

/**
 * 删除
 * @param id 主键
 * @param name 名称
 * @param startTime 开始时间
 */
async function removeRow(id: number, name: string, startTime: string) {
  await ElMessageBox.confirm(
    t("tips.removeWarning", {
      module: t("page.schedulerLogs"),
      data:
        name + " (start: " + dayjs(startTime).format("YYYY-MM-DD HH:mm") + ")"
    }),
    t("tips.confirm"),
    {
      showCancelButton: false,
      confirmButtonType: "danger",
      confirmButtonClass: "w-full",
      confirmButtonText: t("tips.removeButtonText"),
      type: "warning"
    }
  ).then(async () => {
    try {
      await removeMessage(id);
      await load();
      ElMessage.success(t("message.success", { action: t("action.remove") }));
    } catch {
      ElMessage.error(t("message.error", { action: t("action.remove") }));
    }
  });
}

async function onSubmit(formEl: FormInstance) {
  if (!formEl) return;

  const valid = await formEl.validate();
  if (valid) {
    saveLoading.value = true;
    try {
      if (form.value.id) {
        await modifyMessage(form.value.id, form.value);
      } else {
        await createMessage(form.value);
      }
      visible.value = false;

      ElMessage.success(
        t("message.success", {
          action: form.value.id ? t("action.modify") : t("action.create")
        })
      );
      await load();
    } catch {
      ElMessage.error(
        t("message.error", {
          action: form.value.id ? t("action.modify") : t("action.create")
        })
      );
    } finally {
      saveLoading.value = false;
    }
  }
}

/**
 * select change
 * @param value selected value
 */
async function onChange(value: string) {
  form.value.targets = [];
  targetOptions.value = [];
  targetTree.value = [];
  if (value !== "ALL") {
    searchTargets("");
  }
}
</script>

<template>
  <ElCard>
    <ElRow :gutter="20" justify="space-between" class="mb-4">
      <ElCol :span="12">
        <ElInput
          v-model="filter.title!.value"
          clearable
          style="width: 240px"
          class="mr-4"
          :placeholder="$t('placeholder.search')"
        >
          <template #prefix>
            <Icon :icon="actionIcon('search')" width="1.25em" height="1.25em" />
          </template>
        </ElInput>
        <ElButton
          title="search"
          plain
          :type="actionTypes['search']"
          @click="load()"
        >
          <Icon :icon="actionIcon('search')" width="1.25em" height="1.25em" />{{
            $t("action.search")
          }}
        </ElButton>
      </ElCol>

      <ElCol :span="12" class="text-right">
        <ElButton
          v-if="hasAction($route.name, 'create')"
          title="create"
          :type="actionTypes['create']"
          plain
          @click="saveRow()"
        >
          <Icon :icon="actionIcon('create')" width="1.25em" height="1.25em" />{{
            $t("action.create")
          }}
        </ElButton>
      </ElCol>
    </ElRow>

    <ElTable
      ref="tableRef"
      v-loading="loading"
      :data="datas"
      row-key="id"
      table-layout="auto"
    >
      <ElTableColumn type="selection" />
      <ElTableColumn type="index" :label="$t('label.serial')" width="55" />
      <ElTableColumn prop="title" :label="$t('label.title')">
        <template #default="{ row }">
          <ElButton title="title" type="primary" link @click="showRow(row)">
            {{ row.title }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="type" :label="$t('label.type')">
        <template #default="{ row }">
          <ElTag>{{ row.type }}</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="scope" :label="$t('label.scope')">
        <template #default="{ row }">
          <ElBadge is-dot :type="messageScopeTypes[row.scope]" class="mr-1" />
          <ElText :type="messageScopeTypes[row.scope]">
            {{ row.scope }}
          </ElText>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="targets" :label="$t('label.targets')">
        <template #default="{ row }">
          <ElTag
            effect="plain"
            v-for="(item, index) in visibleArray<MessageTarget>(row.targets, 3)"
            :key="index"
            :type="messageScopeTypes[row.scope]"
            class="mr-2"
          >
            {{ item.name }}
          </ElTag>
          <ElPopover
            v-if="row.targets && row.targets.length > 3"
            placement="top-start"
            trigger="hover"
          >
            <template #reference>
              <ElTag effect="plain" :type="messageScopeTypes[row.scope]">
                +{{ row.targets.length - 3 }}
              </ElTag>
            </template>
            <ElTag
              effect="plain"
              v-for="(item, index) in row.targets.slice(3)"
              :key="index"
              :type="messageScopeTypes[row.scope]"
              class="mb-2 mr-2"
            >
              {{ item.name }}
            </ElTag>
          </ElPopover>
        </template>
      </ElTableColumn>
      <ElTableColumn
        prop="status"
        :label="$t('label.status')"
        align="center"
        sortable
      >
        <template #default="{ row }">
          <ElTag :type="messageStatus[row.status]" round effect="dark">
            {{ row.status }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="publishedAt" :label="$t('label.publishedAt')">
        <template #default="{ row }">
          {{
            row.publishedAt
              ? dayjs(row.publishedAt).format("YYYY-MM-DD HH:mm")
              : "-"
          }}
        </template>
      </ElTableColumn>
      <ElTableColumn :label="$t('label.actions')" width="270">
        <template #default="{ row }">
          <template v-if="row.status !== 'PUBLISHED'">
            <ElButton
              v-if="hasAction($route.name, 'modify')"
              title="modify"
              :type="actionTypes['modify']"
              link
              @click="saveRow(row)"
            >
              <Icon
                :icon="actionIcon('modify')"
                width="1.25em"
                height="1.25em"
              />{{ $t("action.modify") }}
            </ElButton>
            <ElButton
              v-if="hasAction($route.name, 'remove')"
              title="remove"
              :type="actionTypes['remove']"
              link
              @click="removeRow(row.id, row.name, row.startTime)"
            >
              <Icon
                :icon="actionIcon('remove')"
                width="1.25em"
                height="1.25em"
              />{{ $t("action.remove") }}
            </ElButton>
            <ElButton
              v-if="row.status === 'DRAFT' && hasAction($route.name, 'publish')"
              title="modify"
              :type="actionTypes['publish']"
              link
              @click="publishRow(row)"
            >
              <Icon
                :icon="actionIcon('publish')"
                width="1.25em"
                height="1.25em"
              />{{ $t("action.publish") }}
            </ElButton>
          </template>
          <template
            v-if="
              row.status === 'PUBLISHED' &&
              dayjs(new Date()).diff(row.publishedAt, 'minute') <= 30
            "
          >
            <ElButton
              v-if="hasAction($route.name, 'revoke')"
              title="revoke"
              :type="actionTypes['revoke']"
              link
              @click="revokeRow(row)"
            >
              <Icon
                :icon="actionIcon('revoke')"
                width="1.25em"
                height="1.25em"
              />{{ $t("action.revoke") }}
            </ElButton>
          </template>
        </template>
      </ElTableColumn>
    </ElTable>
    <ElPagination
      layout="slot, ->, total, prev, pager, next, sizes"
      @change="pageChange"
      :total="total"
    >
      <template #default>
        {{
          $t("message.selectedTotal", {
            total: tableRef?.getSelectionRows().length
          })
        }}
      </template>
    </ElPagination>
  </ElCard>

  <!-- form -->
  <ElDialog
    v-model="visible"
    :title="form.id ? $t('action.modify') : $t('action.create')"
    :show-close="false"
    width="480"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
      <ElRow :gutter="20">
        <ElCol>
          <ElFormItem :label="$t('label.title')" prop="title">
            <ElInput
              v-model="form.title"
              :placeholder="
                $t('placeholder.inputText', { field: $t('label.title') })
              "
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem :label="$t('label.type')" prop="type">
            <ElSelect
              v-model="form.type"
              :options="typeOptions"
              :props="{ value: 'name', label: 'name' }"
              :placeholder="
                $t('placeholder.selectText', { field: $t('label.type') })
              "
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="$t('label.scope')" prop="scope">
            <ElSelect
              v-model="form.scope"
              :disabled="form.id != undefined"
              @change="onChange"
            >
              <ElOption
                v-for="(_, value) in messageScopeTypes"
                :key="value"
                :value="value"
                :label="value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol>
          <ElFormItem :label="$t('label.targets')" prop="targets">
            <ElTreeSelect
              v-if="form.scope === 'GROUP'"
              node-key="id"
              v-model="form.targets"
              multiple
              show-checkbox
              filterable
              :data="targetTree"
              :props="{ label: 'name' }"
              :placeholder="
                $t('placeholder.selectText', { field: $t('label.targets') })
              "
            />
            <ElSelect
              v-else
              v-model="form.targets"
              clearable
              multiple
              filterable
              remote
              :remote-method="searchTargets"
              :disabled="form.scope === 'ALL'"
              :options="targetOptions"
              :placeholder="
                $t('placeholder.selectText', { field: $t('label.targets') })
              "
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol>
          <ElFormItem :label="$t('label.body')" prop="body">
            <ElInput
              v-model="form.body"
              :rows="4"
              type="textarea"
              :placeholder="
                $t('placeholder.inputText', { field: $t('label.body') })
              "
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton title="cancel" @click="visible = false">
        <Icon :icon="actionIcon('cancel')" width="1.25em" height="1.25em" />{{
          $t("action.cancel")
        }}
      </ElButton>
      <ElButton
        title="submit"
        type="primary"
        :loading="saveLoading"
        @click="onSubmit(formRef!)"
      >
        <Icon :icon="actionIcon('submit')" width="1.25em" height="1.25em" />
        {{ $t("action.submit") }}
      </ElButton>
    </template>
  </ElDialog>

  <!-- detail -->
  <ElDialog v-model="detailsVisible" :title="$t('action.details')" width="600">
    <ElDescriptions border label-width="80">
      <ElDescriptionsItem :label="$t('label.title')" :span="3">
        {{ form.title }}
        <ElTag type="primary">
          {{ form.type }}
        </ElTag>
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="form.body" :label="$t('label.body')" :span="3">
        <ElText class="w-110">{{ form.body }}</ElText>
      </ElDescriptionsItem>

      <ElDescriptionsItem :label="$t('label.scope')">
        <ElText :type="messageScopeTypes[form.scope]" round>
          {{ form.scope }}
        </ElText>
      </ElDescriptionsItem>
      <ElDescriptionsItem :label="$t('label.targets')" :span="2">
        <ElTag
          effect="plain"
          v-for="(item, index) in visibleArray<MessageTarget>(
            form.targets as MessageTarget[],
            3
          )"
          :key="index"
          :type="messageScopeTypes[form.scope]"
          class="mr-2"
        >
          {{ typeof item === "number" ? item : item.name }}
        </ElTag>
        <ElPopover
          v-if="form.targets && form.targets.length > 3"
          placement="top-start"
          trigger="hover"
        >
          <template #reference>
            <ElTag effect="plain" :type="messageScopeTypes[form.scope]">
              +{{ form.targets.length - 3 }}
            </ElTag>
          </template>
          <ElTag
            effect="plain"
            v-for="(item, index) in form.targets.slice(3)"
            :key="index"
            :type="messageScopeTypes[form.scope]"
            class="mb-2 mr-2"
          >
            {{ typeof item === "number" ? item : item.name }}
          </ElTag>
        </ElPopover>
      </ElDescriptionsItem>

      <ElDescriptionsItem :label="$t('label.status')">
        <ElTag
          :type="form.status ? messageStatus[form.status] : undefined"
          round
        >
          {{ form.status }}</ElTag
        >
      </ElDescriptionsItem>
      <ElDescriptionsItem :label="$t('label.publishedAt')" :span="2">
        {{
          form.publishedAt
            ? dayjs(form.publishedAt).format("YYYY-MM-DD HH:mm")
            : "-"
        }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </ElDialog>
</template>

<style lang="scss" scoped>
:deep(.el-tag__content) {
  display: inline-flex;
  align-items: center;
}
</style>
