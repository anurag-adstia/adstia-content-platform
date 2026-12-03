
const getPageDescription = (blok: any) => {
    return blok?.carrierReference?.[0]?.content?.metaDescription;
}

export default getPageDescription