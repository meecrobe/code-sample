import { lazy, Suspense, useMemo, useState } from 'react';
import BuyButtonWarningBanner from '@app/components/BuyButtonWarningBanner';
import { DismissableBanner } from '@app/components/DismissableBanner';
import { ErrorState } from '@app/components/ErrorState';
import { ChartsBar } from '@components/ChartsBar';
import { SaveBar } from '@shopify/app-bridge-react';
import {
  Badge,
  BlockStack,
  Button,
  Card,
  FooterHelp,
  FormLayout,
  Layout,
  Link,
  Page,
  PageActions,
  Text,
  TextField,
} from '@shopify/polaris';
import { ClientOnly } from 'remix-utils/client-only';
import { DOCS, getStatusBadgeMeta } from 'utilities';

import { BrokenStatusBanner } from './components/BrokenStatusBanner';
import { CodeCard } from './components/CodeCard';
import { LinkCard } from './components/LinkCard';
import { ProductGrid } from './components/ProductGrid';
import { QRCodeCard } from './components/QRCodeCard';
import { SettingsCard } from './components/SettingsCard';
import { Tabs } from './components/Tabs';
import { useOffer } from './utilities';

const CustomizationTab = lazy(() => import('./components/CustomizationTab'));
const DeleteModal = lazy(() => import('./components/DeleteModal'));
const ChangeStatusModal = lazy(() => import('./components/ChangeStatusModal'));

export { action } from './action';
export { loader } from './loader';

export default function OfferRoute() {
  const {
    isNew,
    isSaving,
    isDeleting,
    buyButtonInstalled,
    banner,
    deleteModal: { closeDeleteModal, deleteModalOpen, openDeleteModal },
    changeStatusModal: { closeStatusModal, openStatusModal, statusModalOpen },
    form: {
      dirty,
      reset,
      submit,
      submitErrors,
      dynamicLists: { items },
      fields: {
        name,
        title,
        status,
        description,
        enableDiscount,
        bypassBrokenStatus,
        discount,
        styles,
        link,
      },
    },
    metrics,
    shortCode,
    directLinkCode,
    widgetCode,
    deleteOffer,
    changeStatus,
    generateQRCode,
  } = useOffer();

  const [badgeTone, badgeContent] = getStatusBadgeMeta(status.value);
  const [selectedTab, setSelectedTab] = useState(0);

  const offerName = name.value || 'Untitled offer';
  const toggledStatus = status.value === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
  const disabledTabs = isNew ? ['customize'] : undefined;
  const saveButtonLoading = isSaving ? '' : undefined;

  const offer = useMemo(
    () => ({
      name: name.value,
      items: items.value,
      title: title.value,
      description: description.value,
      discount: enableDiscount.value ? discount.value : undefined,
      styles,
    }),
    [name.value, items.value, title.value, description.value, enableDiscount.value, discount.value, styles],
  );

  return (
    <Page
      title={offerName}
      titleMetadata={<Badge tone={badgeTone}>{badgeContent}</Badge>}
      backAction={{ content: 'Offers', url: '/app' }}
    >
      <SaveBar open={dirty && selectedTab === 0}>
        <button
          variant="primary"
          loading={saveButtonLoading}
          disabled={isDeleting}
          onClick={() => submit()}
        />
        <button onClick={() => reset()} />
      </SaveBar>

      <BlockStack gap="400">
        {banner && (
          <DismissableBanner title={banner.title} tone={banner.tone}>
            {banner.message}
          </DismissableBanner>
        )}

        {!buyButtonInstalled && <BuyButtonWarningBanner />}

        <BrokenStatusBanner
          status={status.value}
          bypassBrokenStatus={bypassBrokenStatus}
        />

        <Tabs
          selected={selectedTab}
          onSelect={setSelectedTab}
          disabled={disabledTabs}
        />

        {selectedTab === 0 && (
          <Layout>
            <Layout.Section>
              <BlockStack gap="400">
                <Card>
                  <FormLayout>
                    <TextField
                      label="Internal name"
                      autoComplete="off"
                      {...name}
                    />
                    <TextField
                      label="Public title"
                      autoComplete="off"
                      {...title}
                    />
                    <TextField
                      label="Description"
                      multiline={4}
                      autoComplete="off"
                      {...description}
                    />
                  </FormLayout>
                </Card>

                <ProductGrid items={items} submitErrors={submitErrors} />
              </BlockStack>
            </Layout.Section>

            <Layout.Section variant="oneThird">
              <BlockStack gap="400">
                <SettingsCard
                  enableDiscount={enableDiscount}
                  discount={discount}
                />

                {!isNew && (
                  <>
                    <ChartsBar metrics={metrics} />
                    <CodeCard widgetCode={widgetCode} shortCode={shortCode} />
                    <LinkCard directLinkCode={directLinkCode} link={link} />
                    <QRCodeCard
                      link={link}
                      shortCode={shortCode}
                      onGenerate={generateQRCode}
                    />
                  </>
                )}
              </BlockStack>
            </Layout.Section>
          </Layout>
        )}

        {selectedTab === 1 && (
          <Suspense>
            <ClientOnly>
              {() => <CustomizationTab offer={offer} styles={styles} />}
            </ClientOnly>
          </Suspense>
        )}
      </BlockStack>

      <PageActions
        primaryAction={{
          content: status.value === 'ACTIVE' ? 'Deactivate' : 'Activate',
          onAction: () => openStatusModal(),
          loading: false,
        }}
        secondaryActions={[
          {
            content: 'Delete',
            destructive: true,
            onAction: openDeleteModal,
          },
        ]}
      />

      <FooterHelp>
        Need help?{' '}
        <Link url={DOCS} target="_blank">
          Read the docs
        </Link>
      </FooterHelp>

      <Suspense>
        <DeleteModal
          open={deleteModalOpen}
          onClose={closeDeleteModal}
          onDelete={deleteOffer}
        />
        <ChangeStatusModal
          open={statusModalOpen}
          onClose={closeStatusModal}
          onConfirm={() => changeStatus(toggledStatus)}
          targetStatus={toggledStatus}
        />
      </Suspense>
    </Page>
  );
}
