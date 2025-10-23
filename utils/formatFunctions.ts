// utils/formatBalance.ts
export function formatBalance(balance: number, precision: number = 8, locale: string = 'en-US'): string {
  if (isNaN(balance)) return '0';

  if (balance === 0) return '0';

  let formattedBalance = balance.toFixed(precision);

  formattedBalance = formattedBalance.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.$/, '');

  const [integerPart, decimalPart] = formattedBalance.split('.');

  const integerWithCommas = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  const finalBalance = decimalPart ? `${integerWithCommas},${decimalPart}` : integerWithCommas;

  return finalBalance
}

export function formatTokenPrice(price: number, precision: number = 8, currencySymbol: string = '$'): string {
  if (price === 0) return `${currencySymbol}0.00`;

  // Преобразуем цену в строку с нужной точностью
  let formattedPrice = price.toFixed(precision);

  // Если после запятой сплошные нули, отображаем только целое число
  if (Math.abs(price) < 0.01) {
    formattedPrice = price.toFixed(2);
  } else {
    // Убираем лишние нули после запятой, но оставляем хотя бы одно значащее число
    formattedPrice = formattedPrice.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.$/, '');

    // Если после запятой только нули, убираем дробную часть
    if (formattedPrice.indexOf('.') !== -1 && formattedPrice.split('.')[1].match(/^0+$/)) {
      formattedPrice = formattedPrice.split('.')[0];
    }
  }

  // Разделяем на целую и дробную части
  const [integerPart, decimalPart] = formattedPrice.split('.');

  // Добавляем разделители разрядов для целой части (точка для тысяч)
  const integerWithCommas = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  // Если дробная часть пустая, выводим без нее
  if (!decimalPart) {
    return `${currencySymbol}${integerWithCommas}`;
  }

  // Возвращаем финальное отформатированное значение с валютным символом
  return `${currencySymbol}${integerWithCommas},${decimalPart}`;
}

export function formatTokenBalance(
  balance: number,
  precision: number = 8, // По умолчанию 8 знаков после запятой
  locale: string = 'en-US', // Локализация, по умолчанию 'en-US'
  currencySymbol: string = '', // Символ валюты (например, токен)
): string {
  if (balance === 0) return '0'; // Если баланс равен 0, просто возвращаем 0.

  // Преобразуем число в строку с нужной точностью
  let formattedBalance = balance.toFixed(precision);

  // Убираем лишние нули после запятой, но оставляем хотя бы одно значащее число
  formattedBalance = formattedBalance.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.$/, '');

  // Разделяем на целую и дробную части
  const [integerPart, decimalPart] = formattedBalance.split('.');

  // Добавляем разделители разрядов для целой части (например, точка для тысяч)
  const integerWithCommas = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  // Формируем финальную строку
  if (!decimalPart) {
    // Если нет дробной части, возвращаем только целую часть
    return `${currencySymbol}${integerWithCommas}`;
  }

  // Если есть дробная часть, возвращаем и ее
  return `${currencySymbol}${integerWithCommas},${decimalPart}`;
}

// utils/formatAmount.ts
export function formatAmount(amount: number, precision: number = 8, locale: string = 'en-US', currencySymbol: string = ''): string {
  if (amount === 0) return `${currencySymbol}0.00`;

  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);

  // Убираем отрицательные числа, чтобы правильно форматировать
  const formattedAmount = absAmount >= 1_000_000_000 ? 
    (amount / 1_000_000_000).toFixed(precision) + 'B' : 
    absAmount >= 1_000_000 ? 
    (amount / 1_000_000).toFixed(precision) + 'M' : 
    absAmount >= 1_000 ? 
    (amount / 1_000).toFixed(precision) + 'K' : 
    amount.toFixed(precision);

  // Форматируем число в зависимости от локали с разделителем тысяч
  let [integerPart, decimalPart] = formattedAmount.split('.');
  integerPart = new Intl.NumberFormat(locale).format(Number(integerPart));

  // Если есть дробная часть, убираем лишние нули
  if (decimalPart) {
    decimalPart = decimalPart.replace(/0+$/, '');
    if (!decimalPart) return `${currencySymbol}${integerPart}`; // Если дробная часть пустая, возвращаем без неё
    return `${currencySymbol}${integerPart},${decimalPart}`;
  }

  // Если дробной части нет, просто возвращаем целую
  return `${currencySymbol}${integerPart}`;
}

