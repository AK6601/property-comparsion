from app.models.property import SavingsRequest, SavingsResult


def calculate_savings_plan(
    target_price_eur: float, req: SavingsRequest
) -> SavingsResult:
    """
    Calculate required monthly savings using the Sinking Fund Formula.

    Future Price = Price * (1 + appreciation)^n
    Required Monthly = (FV - PV*(1+i)^n) * i / ((1+i)^n - 1)

    Where:
        FV = future target price
        PV = current savings
        i  = monthly interest rate
        n  = total months
    """
    n_months = req.time_horizon_years * 12
    annual_appreciation = req.annual_appreciation_pct / 100.0
    monthly_rate = req.monthly_return_pct / 100.0

    # Future target price with appreciation
    future_price = target_price_eur * ((1 + annual_appreciation) ** req.time_horizon_years)

    # Future value of current savings
    fv_current_savings = req.current_savings * ((1 + monthly_rate) ** n_months)

    # Gap that needs to be filled by monthly contributions
    gap = future_price - fv_current_savings

    if gap <= 0:
        return SavingsResult(
            target_price=target_price_eur,
            future_price=round(future_price, 2),
            current_savings=req.current_savings,
            future_value_of_savings=round(fv_current_savings, 2),
            gap=0,
            required_monthly_savings=0,
            total_contributed=req.current_savings,
            total_interest_earned=round(fv_current_savings - req.current_savings, 2),
            months=n_months,
        )

    # Sinking fund formula for required monthly payment
    if abs(monthly_rate) < 1e-12:
        monthly_savings = gap / n_months
    else:
        compound = (1 + monthly_rate) ** n_months
        denominator = compound - 1
        if abs(denominator) < 1e-12:
            monthly_savings = gap / n_months
        else:
            monthly_savings = gap * monthly_rate / denominator

    # Total contributed = initial savings + all monthly deposits
    total_monthly_deposits = monthly_savings * n_months
    total_contributed = req.current_savings + total_monthly_deposits
    # Interest = final value (future_price) - total cash put in
    total_interest = future_price - total_contributed

    return SavingsResult(
        target_price=target_price_eur,
        future_price=round(future_price, 2),
        current_savings=req.current_savings,
        future_value_of_savings=round(fv_current_savings, 2),
        gap=round(gap, 2),
        required_monthly_savings=round(monthly_savings, 2),
        total_contributed=round(total_contributed, 2),
        total_interest_earned=round(total_interest, 2),
        months=n_months,
    )
